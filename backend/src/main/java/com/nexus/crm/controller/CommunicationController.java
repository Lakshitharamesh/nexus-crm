package com.nexus.crm.controller;

import com.nexus.crm.entity.Activity;
import com.nexus.crm.entity.Customer;
import com.nexus.crm.entity.Employee;
import com.nexus.crm.repository.ActivityRepository;
import com.nexus.crm.repository.CustomerRepository;
import com.nexus.crm.repository.EmployeeRepository;
import com.nexus.crm.repository.LeadRepository;
import com.nexus.crm.security.UserPrincipal;
import com.nexus.crm.service.EmailDispatchService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;

@RestController
@RequestMapping("/api/v1/communication")
public class CommunicationController {

    private final ActivityRepository activityRepository;
    private final EmployeeRepository employeeRepository;
    private final CustomerRepository customerRepository;
    private final LeadRepository leadRepository;
    private final EmailDispatchService emailDispatchService;

    public CommunicationController(
            ActivityRepository activityRepository,
            EmployeeRepository employeeRepository,
            CustomerRepository customerRepository,
            LeadRepository leadRepository,
            EmailDispatchService emailDispatchService
    ) {
        this.activityRepository = activityRepository;
        this.employeeRepository = employeeRepository;
        this.customerRepository = customerRepository;
        this.leadRepository = leadRepository;
        this.emailDispatchService = emailDispatchService;
    }

    public record CommunicationDto(
            Long id,
            String type,
            String subject,
            String description,
            LocalDateTime activityDate,
            Integer durationMinutes,
            String outcome,
            String performedByName,
            Long customerId,
            String customerName,
            Long leadId,
            String leadName
    ) {}

    public record CreateCommunicationRequest(
            @NotBlank String type,
            @NotBlank String subject,
            String description,
            LocalDateTime activityDate,
            Integer durationMinutes,
            String outcome,
            Long customerId,
            Long leadId
    ) {}

    @GetMapping
    @Transactional(readOnly = true)
    public ResponseEntity<Page<CommunicationDto>> list(
            @RequestParam(required = false) String type,
            @RequestParam(required = false) Long customerId,
            @RequestParam(required = false) Long leadId,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size
    ) {
        String term = (search != null && !search.isBlank()) ? search.trim() : null;
        String cleanType = (type != null && !type.isBlank()) ? type.trim() : null;
        Page<CommunicationDto> res = activityRepository
                .searchActivities(cleanType, customerId, leadId, term, PageRequest.of(page, size))
                .map(this::toDto);
        return ResponseEntity.ok(res);
    }

    @PostMapping
    @Transactional
    public ResponseEntity<CommunicationDto> create(
            @Valid @RequestBody CreateCommunicationRequest req,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        Employee actor = employeeRepository.findByUserIdAndDeletedFalse(principal.getId()).orElse(null);
        Activity act = new Activity();
        act.setType(req.type().toUpperCase());
        act.setSubject(req.subject().trim());
        act.setDescription(req.description());
        act.setActivityDate(req.activityDate() != null ? req.activityDate() : LocalDateTime.now());
        act.setDurationMinutes(req.durationMinutes());
        act.setOutcome(req.outcome());
        act.setPerformedBy(actor);

        if (req.customerId() != null) {
            Customer c = customerRepository.findById(req.customerId()).orElse(null);
            act.setCustomer(c);
            if ("EMAIL".equalsIgnoreCase(req.type()) && c != null) {
                emailDispatchService.dispatchEmail(c.getEmail(), req.subject(), req.description());
            }
        }
        if (req.leadId() != null) {
            act.setLead(leadRepository.findById(req.leadId()).orElse(null));
        }

        act = activityRepository.save(act);
        return ResponseEntity.status(HttpStatus.CREATED).body(toDto(act));
    }

    private CommunicationDto toDto(Activity a) {
        return new CommunicationDto(
                a.getId(),
                a.getType(),
                a.getSubject(),
                a.getDescription(),
                a.getActivityDate(),
                a.getDurationMinutes(),
                a.getOutcome(),
                a.getPerformedBy() != null ? a.getPerformedBy().getUser().getFullName() : "System",
                a.getCustomer() != null ? a.getCustomer().getId() : null,
                a.getCustomer() != null ? a.getCustomer().getFirstName() + " " + a.getCustomer().getLastName() : null,
                a.getLead() != null ? a.getLead().getId() : null,
                a.getLead() != null ? a.getLead().getName() : null
        );
    }
}
