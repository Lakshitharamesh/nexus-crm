package com.nexus.crm.dto.customer;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public class CustomerDtos {

    public record CustomerDto(
            Long id,
            String firstName,
            String lastName,
            String fullName,
            String email,
            String phone,
            Long companyId,
            String companyName,
            String companyIndustry,
            String jobTitle,
            String segment,
            String status,
            BigDecimal lifetimeValue,
            Long assignedManagerId,
            String assignedManagerName,
            String leadSource,
            String address,
            String city,
            String country,
            String notes,
            Instant createdAt
    ) {}

    public record CustomerRequest(
            @NotBlank(message = "First name is required") String firstName,
            @NotBlank(message = "Last name is required") String lastName,
            @NotBlank(message = "Email is required") @Email String email,
            String phone,
            String companyName,
            String companyIndustry,
            String jobTitle,
            String segment,
            String status,
            BigDecimal lifetimeValue,
            Long assignedManagerId,
            String leadSource,
            String address,
            String city,
            String country,
            String notes
    ) {}

    public record DealSummaryDto(
            Long id,
            String title,
            BigDecimal amount,
            String stageName,
            String stageColor,
            int probability,
            String expectedCloseDate
    ) {}

    public record ActivitySummaryDto(
            Long id,
            String type,
            String subject,
            String description,
            String activityDate,
            Integer durationMinutes,
            String outcome,
            String performedByName
    ) {}

    public record NoteDto(
            Long id,
            String content,
            String authorName,
            boolean internal,
            Instant createdAt
    ) {}

    public record DocumentDto(
            Long id,
            String fileName,
            String fileType,
            Long fileSize,
            String fileUrl,
            String uploadedByName,
            Instant createdAt
    ) {}

    public record CreateDocumentRequest(
            @NotBlank String fileName,
            String fileType,
            Long fileSize,
            @NotBlank String fileUrl
    ) {}

    public record CreateNoteRequest(@NotBlank String content, Boolean internal) {}

    public record CustomerProfileDto(
            CustomerDto customer,
            List<ActivitySummaryDto> activities,
            List<DealSummaryDto> deals,
            List<DocumentDto> documents,
            List<NoteDto> notes
    ) {}
}
