package com.nexus.crm.service;

import com.nexus.crm.dto.lead.LeadDtos.*;
import com.nexus.crm.entity.*;
import com.nexus.crm.exception.BadRequestException;
import com.nexus.crm.exception.ResourceNotFoundException;
import com.nexus.crm.repository.*;
import org.apache.commons.csv.CSVFormat;
import org.apache.commons.csv.CSVParser;
import org.apache.commons.csv.CSVPrinter;
import org.apache.commons.csv.CSVRecord;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.*;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Service
public class LeadService {

    private final LeadRepository leadRepository;
    private final EmployeeRepository employeeRepository;
    private final CustomerRepository customerRepository;
    private final CompanyRepository companyRepository;
    private final ActivityRepository activityRepository;
    private final NotificationRepository notificationRepository;

    public LeadService(
            LeadRepository leadRepository,
            EmployeeRepository employeeRepository,
            CustomerRepository customerRepository,
            CompanyRepository companyRepository,
            ActivityRepository activityRepository,
            NotificationRepository notificationRepository
    ) {
        this.leadRepository = leadRepository;
        this.employeeRepository = employeeRepository;
        this.customerRepository = customerRepository;
        this.companyRepository = companyRepository;
        this.activityRepository = activityRepository;
        this.notificationRepository = notificationRepository;
    }

    @Transactional(readOnly = true)
    public Page<LeadDto> search(String search, String status, String source, String priority, Long assignedToId, Pageable pageable) {
        return leadRepository.searchLeads(
                blankToNull(search), blankToNull(status), blankToNull(source), blankToNull(priority), assignedToId, pageable
        ).map(this::toDto);
    }

    @Transactional
    public LeadDto create(LeadRequest req) {
        Lead lead = new Lead();
        applyRequest(lead, req);
        return toDto(leadRepository.save(lead));
    }

    @Transactional
    public LeadDto update(Long id, LeadRequest req) {
        Lead lead = leadRepository.findById(id)
                .filter(l -> !l.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Lead", id));
        applyRequest(lead, req);
        return toDto(leadRepository.save(lead));
    }

    @Transactional
    public void delete(Long id) {
        Lead lead = leadRepository.findById(id)
                .filter(l -> !l.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Lead", id));
        lead.setDeleted(true);
        leadRepository.save(lead);
    }

    @Transactional
    public Map<String, Object> convertLead(Long id, Long performedByUserId) {
        Lead lead = leadRepository.findById(id)
                .filter(l -> !l.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Lead", id));

        if (lead.getConvertedCustomer() != null) {
            return Map.of("lead", toDto(lead), "customerId", lead.getConvertedCustomer().getId(), "message", "Lead already converted");
        }

        Customer customer = customerRepository.findByEmailIgnoreCaseAndDeletedFalse(lead.getEmail())
                .orElseGet(() -> {
                    Company company = null;
                    if (lead.getCompanyName() != null && !lead.getCompanyName().isBlank()) {
                        company = companyRepository.findByNameIgnoreCaseAndDeletedFalse(lead.getCompanyName().trim())
                                .orElseGet(() -> {
                                    Company c = new Company();
                                    c.setName(lead.getCompanyName().trim());
                                    return companyRepository.save(c);
                                });
                    }
                    String[] parts = lead.getName().trim().split("\\s+", 2);
                    Customer nc = new Customer();
                    nc.setFirstName(parts[0]);
                    nc.setLastName(parts.length > 1 ? parts[1] : "-");
                    nc.setEmail(lead.getEmail());
                    nc.setPhone(lead.getPhone());
                    nc.setCompany(company);
                    nc.setAssignedManager(lead.getAssignedTo());
                    nc.setLeadSource(lead.getSource());
                    nc.setLifetimeValue(lead.getExpectedValue() != null ? lead.getExpectedValue() : BigDecimal.ZERO);
                    nc.setNotes(lead.getNotes());
                    nc.setSegment("MID_MARKET");
                    nc.setStatus("ACTIVE");
                    return customerRepository.save(nc);
                });

        lead.setStatus("Converted");
        lead.setConvertedCustomer(customer);
        lead.setConvertedAt(Instant.now());
        leadRepository.save(lead);

        Employee performer = employeeRepository.findByUserIdAndDeletedFalse(performedByUserId).orElse(lead.getAssignedTo());
        Activity act = new Activity();
        act.setType("FOLLOW_UP");
        act.setSubject("Lead Converted to Customer: " + lead.getName());
        act.setDescription("Automatically created/linked customer profile from qualified lead.");
        act.setActivityDate(LocalDateTime.now());
        act.setOutcome("Converted");
        act.setPerformedBy(performer);
        act.setCustomer(customer);
        act.setLead(lead);
        activityRepository.save(act);

        if (lead.getAssignedTo() != null) {
            Notification notif = new Notification();
            notif.setUser(lead.getAssignedTo().getUser());
            notif.setTitle("Lead Converted");
            notif.setMessage(lead.getName() + " was converted into an active customer.");
            notif.setType("SUCCESS");
            notif.setLink("/customers/" + customer.getId());
            notificationRepository.save(notif);
        }

        return Map.of("lead", toDto(lead), "customerId", customer.getId(), "message", "Lead converted to customer successfully");
    }

    @Transactional(readOnly = true)
    public byte[] exportCsv() {
        List<Lead> leads = leadRepository.findByDeletedFalseOrderByCreatedAtDesc();
        try (ByteArrayOutputStream out = new ByteArrayOutputStream();
             CSVPrinter printer = new CSVPrinter(new OutputStreamWriter(out, StandardCharsets.UTF_8),
                     CSVFormat.DEFAULT.builder().setHeader("Name", "Company", "Email", "Phone", "Source", "Status", "Priority", "Score", "ExpectedValue", "Notes").get())) {
            for (Lead l : leads) {
                printer.printRecord(l.getName(), l.getCompanyName(), l.getEmail(), l.getPhone(),
                        l.getSource(), l.getStatus(), l.getPriority(), l.getScore(), l.getExpectedValue(), l.getNotes());
            }
            printer.flush();
            return out.toByteArray();
        } catch (IOException e) {
            throw new BadRequestException("Failed to export leads CSV");
        }
    }

    @Transactional
    public Map<String, Object> importCsv(MultipartFile file) {
        if (file.isEmpty()) {
            throw new BadRequestException("CSV file is empty");
        }
        int imported = 0;
        List<String> errors = new ArrayList<>();
        try (Reader reader = new InputStreamReader(file.getInputStream(), StandardCharsets.UTF_8);
             CSVParser parser = CSVFormat.DEFAULT.builder().setHeader().setSkipHeaderRecord(true).setIgnoreHeaderCase(true).setTrim(true).get().parse(reader)) {
            if (!parser.getHeaderMap().containsKey("Name") && !parser.getHeaderMap().containsKey("name")) {
                throw new BadRequestException("CSV must contain 'Name' and 'Email' columns");
            }
            for (CSVRecord rec : parser) {
                try {
                    String name = rec.isMapped("Name") ? rec.get("Name") : null;
                    String email = rec.isMapped("Email") ? rec.get("Email") : null;
                    if (name == null || name.isBlank() || email == null || email.isBlank()) continue;
                    Lead l = new Lead();
                    l.setName(name);
                    l.setCompanyName(rec.isMapped("Company") ? rec.get("Company") : null);
                    l.setEmail(email);
                    l.setPhone(rec.isMapped("Phone") ? rec.get("Phone") : null);
                    l.setSource(rec.isMapped("Source") && !rec.get("Source").isBlank() ? rec.get("Source") : "WEBSITE");
                    l.setStatus(rec.isMapped("Status") && !rec.get("Status").isBlank() ? rec.get("Status") : "New");
                    l.setPriority(rec.isMapped("Priority") && !rec.get("Priority").isBlank() ? rec.get("Priority") : "MEDIUM");
                    l.setScore(rec.isMapped("Score") && !rec.get("Score").isBlank() ? Integer.parseInt(rec.get("Score")) : 50);
                    l.setExpectedValue(rec.isMapped("ExpectedValue") && !rec.get("ExpectedValue").isBlank()
                            ? new BigDecimal(rec.get("ExpectedValue")) : BigDecimal.ZERO);
                    l.setNotes(rec.isMapped("Notes") ? rec.get("Notes") : null);
                    leadRepository.save(l);
                    imported++;
                } catch (Exception rowEx) {
                    errors.add("Row " + rec.getRecordNumber() + ": " + rowEx.getMessage());
                }
            }
        } catch (IOException e) {
            throw new BadRequestException("Could not parse CSV file: " + e.getMessage());
        }
        return Map.of("importedCount", imported, "errors", errors);
    }

    private void applyRequest(Lead lead, LeadRequest req) {
        lead.setName(req.name().trim());
        lead.setCompanyName(req.companyName());
        lead.setEmail(req.email().trim().toLowerCase());
        lead.setPhone(req.phone());
        lead.setSource(req.source());
        lead.setStatus(req.status() != null && !req.status().isBlank() ? req.status() : "New");
        lead.setPriority(req.priority() != null && !req.priority().isBlank() ? req.priority() : "MEDIUM");
        lead.setScore(req.score() != null ? req.score() : 50);
        lead.setExpectedValue(req.expectedValue() != null ? req.expectedValue() : BigDecimal.ZERO);
        lead.setNotes(req.notes());
        if (req.assignedToId() != null) {
            lead.setAssignedTo(employeeRepository.findById(req.assignedToId())
                    .orElseThrow(() -> new ResourceNotFoundException("Employee", req.assignedToId())));
        } else {
            lead.setAssignedTo(null);
        }
    }

    public LeadDto toDto(Lead l) {
        return new LeadDto(
                l.getId(),
                l.getName(),
                l.getCompanyName(),
                l.getEmail(),
                l.getPhone(),
                l.getSource(),
                l.getStatus(),
                l.getPriority(),
                l.getScore(),
                l.getExpectedValue(),
                l.getNotes(),
                l.getAssignedTo() != null ? l.getAssignedTo().getId() : null,
                l.getAssignedTo() != null ? l.getAssignedTo().getUser().getFullName() : null,
                l.getConvertedCustomer() != null ? l.getConvertedCustomer().getId() : null,
                l.getCreatedAt()
        );
    }

    private String blankToNull(String val) {
        return (val == null || val.isBlank()) ? null : val.trim();
    }
}
