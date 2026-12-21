package com.nexus.crm.dto.deal;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public class DealDtos {

    public record StageDto(
            Long id,
            String name,
            int displayOrder,
            int defaultProbability,
            String color,
            boolean closedWon,
            boolean closedLost
    ) {}

    public record DealDto(
            Long id,
            String title,
            BigDecimal amount,
            Long stageId,
            String stageName,
            String stageColor,
            boolean closedWon,
            boolean closedLost,
            int probability,
            LocalDate expectedCloseDate,
            Long customerId,
            String customerName,
            Long companyId,
            String companyName,
            Long assignedToId,
            String assignedToName,
            String description,
            Instant closedAt,
            Instant createdAt
    ) {}

    public record DealRequest(
            @NotBlank(message = "Deal title is required") String title,
            @NotNull(message = "Amount is required") BigDecimal amount,
            @NotNull(message = "Stage is required") Long stageId,
            @Min(0) @Max(100) Integer probability,
            LocalDate expectedCloseDate,
            Long customerId,
            Long assignedToId,
            String description
    ) {}

    public record MoveStageRequest(@NotNull Long stageId) {}

    public record PipelineBoardResponse(
            List<StageDto> stages,
            List<DealDto> deals,
            BigDecimal totalPipelineValue,
            BigDecimal weightedForecast,
            BigDecimal closedWonValue,
            double winRate
    ) {}
}
