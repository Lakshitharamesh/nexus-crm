package com.nexus.crm.service;

import com.nexus.crm.dto.customer.CustomerDtos.*;
import com.nexus.crm.entity.*;
import com.nexus.crm.exception.ResourceNotFoundException;
import com.nexus.crm.repository.*;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
public class CustomerService {

    private final CustomerRepository customerRepository;
    private final CompanyRepository companyRepository;
    private final EmployeeRepository employeeRepository;
    private final DealRepository dealRepository;
    private final ActivityRepository activityRepository;
    private final DocumentRepository documentRepository;
    private final NoteRepository noteRepository;
    private final UserRepository userRepository;

    public CustomerService(
            CustomerRepository customerRepository,
            CompanyRepository companyRepository,
            EmployeeRepository employeeRepository,
            DealRepository dealRepository,
            ActivityRepository activityRepository,
            DocumentRepository documentRepository,
            NoteRepository noteRepository,
            UserRepository userRepository
    ) {
        this.customerRepository = customerRepository;
        this.companyRepository = companyRepository;
        this.employeeRepository = employeeRepository;
        this.dealRepository = dealRepository;
        this.activityRepository = activityRepository;
        this.documentRepository = documentRepository;
        this.noteRepository = noteRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public Page<CustomerDto> search(String search, String segment, String status, Long managerId, Pageable pageable) {
        return customerRepository.searchCustomers(
                blankToNull(search), blankToNull(segment), blankToNull(status), managerId, pageable
        ).map(this::toDto);
    }

    @Transactional(readOnly = true)
    public List<CustomerDto> listAll() {
        return customerRepository.findByDeletedFalseOrderByCreatedAtDesc().stream().map(this::toDto).toList();
    }

    @Transactional(readOnly = true)
    public CustomerProfileDto getProfile(Long id) {
        Customer c = findActive(id);
        List<ActivitySummaryDto> activities = activityRepository.findByCustomerIdOrderByActivityDateDesc(id).stream()
                .map(a -> new ActivitySummaryDto(a.getId(), a.getType(), a.getSubject(), a.getDescription(),
                        a.getActivityDate().toString(), a.getDurationMinutes(), a.getOutcome(),
                        a.getPerformedBy() != null ? a.getPerformedBy().getUser().getFullName() : "System"))
                .toList();

        List<DealSummaryDto> deals = dealRepository.findByCustomerIdAndDeletedFalseOrderByCreatedAtDesc(id).stream()
                .map(d -> new DealSummaryDto(d.getId(), d.getTitle(), d.getAmount(),
                        d.getStage().getName(), d.getStage().getColor(), d.getProbability(),
                        d.getExpectedCloseDate() != null ? d.getExpectedCloseDate().toString() : null))
                .toList();

        List<DocumentDto> docs = documentRepository.findByCustomerIdOrderByCreatedAtDesc(id).stream()
                .map(doc -> new DocumentDto(doc.getId(), doc.getFileName(), doc.getFileType(), doc.getFileSize(),
                        doc.getFileUrl(), doc.getUploadedBy() != null ? doc.getUploadedBy().getFullName() : "System",
                        doc.getCreatedAt()))
                .toList();

        List<NoteDto> notes = noteRepository.findByCustomerIdOrderByCreatedAtDesc(id).stream()
                .map(n -> new NoteDto(n.getId(), n.getContent(),
                        n.getAuthor() != null ? n.getAuthor().getFullName() : "System",
                        n.isInternal(), n.getCreatedAt()))
                .toList();

        return new CustomerProfileDto(toDto(c), activities, deals, docs, notes);
    }

    @Transactional
    public CustomerDto create(CustomerRequest req) {
        Customer c = new Customer();
        applyRequest(c, req);
        return toDto(customerRepository.save(c));
    }

    @Transactional
    public CustomerDto update(Long id, CustomerRequest req) {
        Customer c = findActive(id);
        applyRequest(c, req);
        return toDto(customerRepository.save(c));
    }

    @Transactional
    public void delete(Long id) {
        Customer c = findActive(id);
        c.setDeleted(true);
        customerRepository.save(c);
    }

    @Transactional
    public NoteDto addNote(Long customerId, CreateNoteRequest req, Long userId) {
        Customer c = findActive(customerId);
        User author = userRepository.findById(userId).orElse(null);
        Note note = new Note();
        note.setCustomer(c);
        note.setAuthor(author);
        note.setContent(req.content().trim());
        note.setInternal(req.internal() == null || req.internal());
        note = noteRepository.save(note);
        return new NoteDto(note.getId(), note.getContent(), author != null ? author.getFullName() : "System", note.isInternal(), note.getCreatedAt());
    }

    @Transactional
    public DocumentDto addDocument(Long customerId, CreateDocumentRequest req, Long userId) {
        Customer c = findActive(customerId);
        User uploader = userRepository.findById(userId).orElse(null);
        Document doc = new Document();
        doc.setCustomer(c);
        doc.setUploadedBy(uploader);
        doc.setFileName(req.fileName().trim());
        doc.setFileType(req.fileType());
        doc.setFileSize(req.fileSize());
        doc.setFileUrl(req.fileUrl().trim());
        doc = documentRepository.save(doc);
        return new DocumentDto(doc.getId(), doc.getFileName(), doc.getFileType(), doc.getFileSize(),
                doc.getFileUrl(), uploader != null ? uploader.getFullName() : "System", doc.getCreatedAt());
    }

    @Transactional
    public void deleteDocument(Long docId) {
        documentRepository.deleteById(docId);
    }

    private Customer findActive(Long id) {
        return customerRepository.findById(id)
                .filter(c -> !c.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Customer", id));
    }

    private void applyRequest(Customer c, CustomerRequest req) {
        c.setFirstName(req.firstName().trim());
        c.setLastName(req.lastName().trim());
        c.setEmail(req.email().trim().toLowerCase());
        c.setPhone(req.phone());
        c.setJobTitle(req.jobTitle());
        c.setSegment(req.segment() != null && !req.segment().isBlank() ? req.segment() : "MID_MARKET");
        c.setStatus(req.status() != null && !req.status().isBlank() ? req.status() : "ACTIVE");
        c.setLifetimeValue(req.lifetimeValue() != null ? req.lifetimeValue() : BigDecimal.ZERO);
        c.setLeadSource(req.leadSource());
        c.setAddress(req.address());
        c.setCity(req.city());
        c.setCountry(req.country());
        c.setNotes(req.notes());

        if (req.companyName() != null && !req.companyName().isBlank()) {
            Company comp = companyRepository.findByNameIgnoreCaseAndDeletedFalse(req.companyName().trim())
                    .orElseGet(() -> {
                        Company nc = new Company();
                        nc.setName(req.companyName().trim());
                        nc.setIndustry(req.companyIndustry());
                        return companyRepository.save(nc);
                    });
            c.setCompany(comp);
        }

        if (req.assignedManagerId() != null) {
            c.setAssignedManager(employeeRepository.findById(req.assignedManagerId())
                    .orElseThrow(() -> new ResourceNotFoundException("Employee", req.assignedManagerId())));
        } else {
            c.setAssignedManager(null);
        }
    }

    public CustomerDto toDto(Customer c) {
        return new CustomerDto(
                c.getId(),
                c.getFirstName(),
                c.getLastName(),
                c.getFirstName() + " " + c.getLastName(),
                c.getEmail(),
                c.getPhone(),
                c.getCompany() != null ? c.getCompany().getId() : null,
                c.getCompany() != null ? c.getCompany().getName() : null,
                c.getCompany() != null ? c.getCompany().getIndustry() : null,
                c.getJobTitle(),
                c.getSegment(),
                c.getStatus(),
                c.getLifetimeValue(),
                c.getAssignedManager() != null ? c.getAssignedManager().getId() : null,
                c.getAssignedManager() != null ? c.getAssignedManager().getUser().getFullName() : null,
                c.getLeadSource(),
                c.getAddress(),
                c.getCity(),
                c.getCountry(),
                c.getNotes(),
                c.getCreatedAt()
        );
    }

    private String blankToNull(String val) {
        return (val == null || val.isBlank()) ? null : val.trim();
    }
}
