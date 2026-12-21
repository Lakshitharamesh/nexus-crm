package com.nexus.crm.controller;

import com.nexus.crm.dto.customer.CustomerDtos.*;
import com.nexus.crm.security.UserPrincipal;
import com.nexus.crm.service.CustomerService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/customers")
public class CustomerController {

    private final CustomerService customerService;

    public CustomerController(CustomerService customerService) {
        this.customerService = customerService;
    }

    @GetMapping
    public ResponseEntity<Page<CustomerDto>> list(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String segment,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) Long managerId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        return ResponseEntity.ok(customerService.search(
                search, segment, status, managerId,
                PageRequest.of(page, size, Sort.by("createdAt").descending())));
    }

    @GetMapping("/all")
    public ResponseEntity<List<CustomerDto>> listAll() {
        return ResponseEntity.ok(customerService.listAll());
    }

    @GetMapping("/{id}/profile")
    public ResponseEntity<CustomerProfileDto> getProfile(@PathVariable Long id) {
        return ResponseEntity.ok(customerService.getProfile(id));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','CRM_ADMIN','SALES_MANAGER','SALES_REP')")
    public ResponseEntity<CustomerDto> create(@Valid @RequestBody CustomerRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(customerService.create(request));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','CRM_ADMIN','SALES_MANAGER','SALES_REP')")
    public ResponseEntity<CustomerDto> update(@PathVariable Long id, @Valid @RequestBody CustomerRequest request) {
        return ResponseEntity.ok(customerService.update(id, request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPER_ADMIN','CRM_ADMIN','SALES_MANAGER')")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        customerService.delete(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/notes")
    public ResponseEntity<NoteDto> addNote(
            @PathVariable Long id,
            @Valid @RequestBody CreateNoteRequest request,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(customerService.addNote(id, request, principal.getId()));
    }

    @PostMapping("/{id}/documents")
    public ResponseEntity<DocumentDto> addDocument(
            @PathVariable Long id,
            @Valid @RequestBody CreateDocumentRequest request,
            @AuthenticationPrincipal UserPrincipal principal
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(customerService.addDocument(id, request, principal.getId()));
    }

    @DeleteMapping("/documents/{docId}")
    public ResponseEntity<Void> deleteDocument(@PathVariable Long docId) {
        customerService.deleteDocument(docId);
        return ResponseEntity.noContent().build();
    }
}
