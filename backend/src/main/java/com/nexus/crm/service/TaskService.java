package com.nexus.crm.service;

import com.nexus.crm.dto.task.TaskDtos.*;
import com.nexus.crm.entity.*;
import com.nexus.crm.exception.ResourceNotFoundException;
import com.nexus.crm.repository.*;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class TaskService {

    private final TaskRepository taskRepository;
    private final EmployeeRepository employeeRepository;
    private final CustomerRepository customerRepository;
    private final LeadRepository leadRepository;
    private final DealRepository dealRepository;
    private final UserRepository userRepository;
    private final ActivityRepository activityRepository;

    public TaskService(
            TaskRepository taskRepository,
            EmployeeRepository employeeRepository,
            CustomerRepository customerRepository,
            LeadRepository leadRepository,
            DealRepository dealRepository,
            UserRepository userRepository,
            ActivityRepository activityRepository
    ) {
        this.taskRepository = taskRepository;
        this.employeeRepository = employeeRepository;
        this.customerRepository = customerRepository;
        this.leadRepository = leadRepository;
        this.dealRepository = dealRepository;
        this.userRepository = userRepository;
        this.activityRepository = activityRepository;
    }

    @Transactional(readOnly = true)
    public Page<TaskDto> search(String search, String status, String priority, Long assignedToId, Pageable pageable) {
        return taskRepository.searchTasks(blankToNull(search), blankToNull(status), blankToNull(priority), assignedToId, pageable)
                .map(this::toDto);
    }

    @Transactional(readOnly = true)
    public List<TaskDto> listAllForCalendar() {
        return taskRepository.findByDeletedFalseOrderByDueDateAsc().stream().map(this::toDto).toList();
    }

    @Transactional
    public TaskDto create(TaskRequest req, Long creatorUserId) {
        Task task = new Task();
        task.setCreatedBy(userRepository.findById(creatorUserId).orElse(null));
        applyRequest(task, req);
        return toDto(taskRepository.save(task));
    }

    @Transactional
    public TaskDto update(Long id, TaskRequest req) {
        Task task = findActive(id);
        applyRequest(task, req);
        return toDto(taskRepository.save(task));
    }

    @Transactional
    public TaskDto toggleComplete(Long id, Long actorUserId) {
        Task task = findActive(id);
        boolean completing = !"COMPLETED".equals(task.getStatus());
        task.setStatus(completing ? "COMPLETED" : "PENDING");
        task.setCompletedAt(completing ? Instant.now() : null);
        task = taskRepository.save(task);

        if (completing) {
            Employee actor = employeeRepository.findByUserIdAndDeletedFalse(actorUserId).orElse(task.getAssignedTo());
            Activity act = new Activity();
            act.setType("FOLLOW_UP");
            act.setSubject("Task Completed: " + task.getTitle());
            act.setDescription(task.getDescription());
            act.setActivityDate(LocalDateTime.now());
            act.setOutcome("Completed");
            act.setPerformedBy(actor);
            act.setCustomer(task.getRelatedCustomer());
            act.setLead(task.getRelatedLead());
            act.setDeal(task.getRelatedDeal());
            activityRepository.save(act);
        }
        return toDto(task);
    }

    @Transactional
    public void delete(Long id) {
        Task task = findActive(id);
        task.setDeleted(true);
        taskRepository.save(task);
    }

    private Task findActive(Long id) {
        return taskRepository.findById(id)
                .filter(t -> !t.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Task", id));
    }

    private void applyRequest(Task task, TaskRequest req) {
        task.setTitle(req.title().trim());
        task.setDescription(req.description());
        task.setDueDate(req.dueDate());
        task.setPriority(req.priority() != null && !req.priority().isBlank() ? req.priority() : "MEDIUM");
        task.setStatus(req.status() != null && !req.status().isBlank() ? req.status() : "PENDING");
        task.setReminderAt(req.reminderAt());
        if ("COMPLETED".equals(task.getStatus()) && task.getCompletedAt() == null) {
            task.setCompletedAt(Instant.now());
        }

        task.setAssignedTo(req.assignedToId() != null
                ? employeeRepository.findById(req.assignedToId()).orElseThrow(() -> new ResourceNotFoundException("Employee", req.assignedToId()))
                : null);
        task.setRelatedCustomer(req.relatedCustomerId() != null
                ? customerRepository.findById(req.relatedCustomerId()).orElse(null) : null);
        task.setRelatedLead(req.relatedLeadId() != null
                ? leadRepository.findById(req.relatedLeadId()).orElse(null) : null);
        task.setRelatedDeal(req.relatedDealId() != null
                ? dealRepository.findById(req.relatedDealId()).orElse(null) : null);
    }

    public TaskDto toDto(Task t) {
        return new TaskDto(
                t.getId(),
                t.getTitle(),
                t.getDescription(),
                t.getDueDate(),
                t.getPriority(),
                t.getStatus(),
                t.getReminderAt(),
                t.getAssignedTo() != null ? t.getAssignedTo().getId() : null,
                t.getAssignedTo() != null ? t.getAssignedTo().getUser().getFullName() : null,
                t.getRelatedCustomer() != null ? t.getRelatedCustomer().getId() : null,
                t.getRelatedCustomer() != null ? t.getRelatedCustomer().getFirstName() + " " + t.getRelatedCustomer().getLastName() : null,
                t.getRelatedLead() != null ? t.getRelatedLead().getId() : null,
                t.getRelatedLead() != null ? t.getRelatedLead().getName() : null,
                t.getRelatedDeal() != null ? t.getRelatedDeal().getId() : null,
                t.getRelatedDeal() != null ? t.getRelatedDeal().getTitle() : null,
                t.getCompletedAt()
        );
    }

    private String blankToNull(String val) {
        return (val == null || val.isBlank()) ? null : val.trim();
    }
}
