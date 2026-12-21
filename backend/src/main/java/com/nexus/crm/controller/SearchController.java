package com.nexus.crm.controller;

import com.nexus.crm.repository.CustomerRepository;
import com.nexus.crm.repository.DealRepository;
import com.nexus.crm.repository.LeadRepository;
import com.nexus.crm.repository.TaskRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.ArrayList;
import java.util.List;

@RestController
@RequestMapping("/api/v1/search")
public class SearchController {

    private final LeadRepository leadRepository;
    private final CustomerRepository customerRepository;
    private final DealRepository dealRepository;
    private final TaskRepository taskRepository;

    public SearchController(LeadRepository leadRepository, CustomerRepository customerRepository,
                            DealRepository dealRepository, TaskRepository taskRepository) {
        this.leadRepository = leadRepository;
        this.customerRepository = customerRepository;
        this.dealRepository = dealRepository;
        this.taskRepository = taskRepository;
    }

    public record SearchResult(String type, Long id, String title, String subtitle, String link) {}

    @GetMapping
    @Transactional(readOnly = true)
    public ResponseEntity<List<SearchResult>> globalSearch(@RequestParam("q") String q) {
        if (q == null || q.trim().length() < 2) {
            return ResponseEntity.ok(List.of());
        }
        String term = q.trim();
        var pageable = PageRequest.of(0, 4);
        List<SearchResult> results = new ArrayList<>();

        leadRepository.searchLeads(term, null, null, null, null, pageable)
                .forEach(l -> results.add(new SearchResult("Lead", l.getId(), l.getName(),
                        l.getCompanyName() != null ? l.getCompanyName() : l.getEmail(), "/leads")));

        customerRepository.searchCustomers(term, null, null, null, pageable)
                .forEach(c -> results.add(new SearchResult("Customer", c.getId(),
                        c.getFirstName() + " " + c.getLastName(),
                        c.getCompany() != null ? c.getCompany().getName() : c.getEmail(),
                        "/customers/" + c.getId())));

        dealRepository.searchDeals(term, null, null, pageable)
                .forEach(d -> results.add(new SearchResult("Deal", d.getId(), d.getTitle(),
                        d.getStage().getName() + " · $" + d.getAmount(), "/pipeline")));

        taskRepository.searchTasks(term, null, null, null, pageable)
                .forEach(t -> results.add(new SearchResult("Task", t.getId(), t.getTitle(),
                        t.getPriority() + " · " + t.getStatus(), "/tasks")));

        return ResponseEntity.ok(results);
    }
}
