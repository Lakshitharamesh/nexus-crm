package com.nexus.crm.dto.task;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.Instant;
import java.time.LocalDateTime;

public class TaskDtos {

    public record TaskDto(
            Long id,
            String title,
            String description,
            LocalDateTime dueDate,
            String priority,
            String status,
            LocalDateTime reminderAt,
            Long assignedToId,
            String assignedToName,
            Long relatedCustomerId,
            String relatedCustomerName,
            Long relatedLeadId,
            String relatedLeadName,
            Long relatedDealId,
            String relatedDealTitle,
            Instant completedAt
    ) {}

    public record TaskRequest(
            @NotBlank(message = "Task title is required") String title,
            String description,
            @NotNull(message = "Due date is required") LocalDateTime dueDate,
            String priority,
            String status,
            LocalDateTime reminderAt,
            Long assignedToId,
            Long relatedCustomerId,
            Long relatedLeadId,
            Long relatedDealId
    ) {}
}
