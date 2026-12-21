package com.nexus.crm.dto.dashboard;

import java.math.BigDecimal;
import java.util.List;

public record DashboardResponse(
        KpiSummary kpis,
        List<MonthlyRevenuePoint> revenueTrend,
        List<FunnelStagePoint> leadFunnel,
        List<PipelineStagePoint> salesPipeline,
        List<ActivityItemDto> recentActivities,
        List<ActivityItemDto> upcomingMeetings,
        List<TopRepDto> topRepresentatives
) {
    public record KpiSummary(
            long totalCustomers,
            long totalLeads,
            long newLeadsThisMonth,
            long activeDeals,
            BigDecimal totalRevenue,
            double conversionRate,
            long pendingFollowUps,
            double salesPerformance
    ) {}

    public record MonthlyRevenuePoint(String month, BigDecimal revenue, long dealsWon) {}

    public record FunnelStagePoint(String status, long count, String color) {}

    public record PipelineStagePoint(String stage, long dealCount, BigDecimal totalValue, String color) {}

    public record ActivityItemDto(
            Long id,
            String type,
            String subject,
            String description,
            String activityDate,
            String performedByName,
            String relatedEntityName
    ) {}

    public record TopRepDto(
            Long employeeId,
            String name,
            String jobTitle,
            long dealsWon,
            BigDecimal revenueGenerated,
            BigDecimal monthlyTarget,
            double targetAttainment
    ) {}
}
