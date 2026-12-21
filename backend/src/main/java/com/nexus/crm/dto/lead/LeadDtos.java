package com.nexus.crm.dto.lead;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;

import java.math.BigDecimal;
import java.time.Instant;

public class LeadDtos {

    public record LeadDto(
            Long id,
            String name,
            String companyName,
            String email,
            String phone,
            String source,
            String status,
            String priority,
            int score,
            BigDecimal expectedValue,
            String notes,
            Long assignedToId,
            String assignedToName,
            Long convertedCustomerId,
            Instant createdAt
    ) {}

    public record LeadRequest(
            @NotBlank(message = "Lead name is required") String name,
            String companyName,
            @NotBlank(message = "Email is required") @Email(message = "Invalid email") String email,
            String phone,
            @NotBlank(message = "Source is required") String source,
            String status,
            String priority,
            @Min(0) @Max(100) Integer score,
            BigDecimal expectedValue,
            String notes,
            Long assignedToId
    ) {}
}
