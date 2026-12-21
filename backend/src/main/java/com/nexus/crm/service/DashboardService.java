package com.nexus.crm.service;

import com.nexus.crm.dto.dashboard.DashboardResponse;
import com.nexus.crm.dto.dashboard.DashboardResponse.*;
import com.nexus.crm.entity.*;
import com.nexus.crm.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.*;
import java.time.format.TextStyle;
import java.util.*;

@Service
public class DashboardService {

    private final CustomerRepository customerRepository;
    private final LeadRepository leadRepository;
    private final DealRepository dealRepository;
    private final TaskRepository taskRepository;
    private final ActivityRepository activityRepository;
    private final EmployeeRepository employeeRepository;
    private final PipelineStageRepository pipelineStageRepository;
    private final LeadStatusRepository leadStatusRepository;

    public DashboardService(
            CustomerRepository customerRepository,
            LeadRepository leadRepository,
            DealRepository dealRepository,
            TaskRepository taskRepository,
            ActivityRepository activityRepository,
            EmployeeRepository employeeRepository,
            PipelineStageRepository pipelineStageRepository,
            LeadStatusRepository leadStatusRepository
    ) {
        this.customerRepository = customerRepository;
        this.leadRepository = leadRepository;
        this.dealRepository = dealRepository;
        this.taskRepository = taskRepository;
        this.activityRepository = activityRepository;
        this.employeeRepository = employeeRepository;
        this.pipelineStageRepository = pipelineStageRepository;
        this.leadStatusRepository = leadStatusRepository;
    }

    @Transactional(readOnly = true)
    public DashboardResponse getDashboardData() {
        long totalCustomers = customerRepository.countByDeletedFalse();
        long totalLeads = leadRepository.countByDeletedFalse();
        Instant startOfMonth = LocalDate.now().withDayOfMonth(1).atStartOfDay(ZoneOffset.UTC).toInstant();
        long newLeadsThisMonth = leadRepository.countByDeletedFalseAndCreatedAtAfter(startOfMonth);
        long activeDeals = dealRepository.countActiveDeals();
        BigDecimal totalRevenue = dealRepository.sumWonRevenue();
        long convertedLeads = leadRepository.countByDeletedFalseAndStatus("Converted");
        double conversionRate = totalLeads > 0 ? Math.round((convertedLeads * 1000.0) / totalLeads) / 10.0 : 0.0;
        long pendingFollowUps = taskRepository.countByDeletedFalseAndStatusNot("COMPLETED");

        List<Employee> employees = employeeRepository.findByDeletedFalseOrderByUserFullNameAsc();
        BigDecimal totalTarget = employees.stream()
                .map(Employee::getMonthlyTarget)
                .filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        double salesPerformance = totalTarget.compareTo(BigDecimal.ZERO) > 0
                ? totalRevenue.multiply(BigDecimal.valueOf(100)).divide(totalTarget, 1, RoundingMode.HALF_UP).doubleValue()
                : 0.0;

        KpiSummary kpis = new KpiSummary(
                totalCustomers, totalLeads, newLeadsThisMonth, activeDeals,
                totalRevenue, conversionRate, pendingFollowUps, salesPerformance
        );

        List<Deal> allDeals = dealRepository.findByDeletedFalseOrderByCreatedAtDesc();
        List<MonthlyRevenuePoint> revenueTrend = buildRevenueTrend(allDeals);
        List<FunnelStagePoint> leadFunnel = buildLeadFunnel();
        List<PipelineStagePoint> salesPipeline = buildPipeline(allDeals);

        List<ActivityItemDto> recentActivities = activityRepository.findTop15ByOrderByActivityDateDesc()
                .stream()
                .limit(8)
                .map(this::toActivityItem)
                .toList();

        List<ActivityItemDto> upcomingMeetings = activityRepository
                .findByTypeAndActivityDateAfterOrderByActivityDateAsc("MEETING", LocalDateTime.now().minusHours(1))
                .stream()
                .limit(6)
                .map(this::toActivityItem)
                .toList();

        List<TopRepDto> topReps = buildTopReps(employees, allDeals);

        return new DashboardResponse(kpis, revenueTrend, leadFunnel, salesPipeline, recentActivities, upcomingMeetings, topReps);
    }

    private List<MonthlyRevenuePoint> buildRevenueTrend(List<Deal> deals) {
        List<MonthlyRevenuePoint> points = new ArrayList<>();
        LocalDate now = LocalDate.now();
        for (int i = 5; i >= 0; i--) {
            YearMonth ym = YearMonth.from(now.minusMonths(i));
            String label = ym.getMonth().getDisplayName(TextStyle.SHORT, Locale.ENGLISH) + " " + String.valueOf(ym.getYear()).substring(2);
            BigDecimal monthRev = BigDecimal.ZERO;
            long wonCount = 0;
            for (Deal d : deals) {
                if (d.getStage().isClosedWon()) {
                    Instant ref = d.getClosedAt() != null ? d.getClosedAt() : d.getUpdatedAt();
                    LocalDate dt = ref.atZone(ZoneOffset.UTC).toLocalDate();
                    if (YearMonth.from(dt).equals(ym)) {
                        monthRev = monthRev.add(d.getAmount());
                        wonCount++;
                    }
                }
            }
            points.add(new MonthlyRevenuePoint(label, monthRev, wonCount));
        }
        return points;
    }

    private List<FunnelStagePoint> buildLeadFunnel() {
        List<Lead> leads = leadRepository.findByDeletedFalseOrderByCreatedAtDesc();
        return leadStatusRepository.findAllByOrderByDisplayOrderAsc().stream()
                .map(st -> {
                    long count = leads.stream().filter(l -> st.getName().equalsIgnoreCase(l.getStatus())).count();
                    return new FunnelStagePoint(st.getName(), count, st.getColor());
                })
                .toList();
    }

    private List<PipelineStagePoint> buildPipeline(List<Deal> deals) {
        return pipelineStageRepository.findAllByOrderByDisplayOrderAsc().stream()
                .map(st -> {
                    List<Deal> stageDeals = deals.stream().filter(d -> d.getStage().getId().equals(st.getId())).toList();
                    BigDecimal sum = stageDeals.stream().map(Deal::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
                    return new PipelineStagePoint(st.getName(), stageDeals.size(), sum, st.getColor());
                })
                .toList();
    }

    private List<TopRepDto> buildTopReps(List<Employee> employees, List<Deal> deals) {
        return employees.stream()
                .map(emp -> {
                    List<Deal> wonDeals = deals.stream()
                            .filter(d -> d.getAssignedTo() != null && d.getAssignedTo().getId().equals(emp.getId()) && d.getStage().isClosedWon())
                            .toList();
                    BigDecimal rev = wonDeals.stream().map(Deal::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
                    double attainment = emp.getMonthlyTarget() != null && emp.getMonthlyTarget().compareTo(BigDecimal.ZERO) > 0
                            ? rev.multiply(BigDecimal.valueOf(100)).divide(emp.getMonthlyTarget(), 1, RoundingMode.HALF_UP).doubleValue()
                            : 0.0;
                    return new TopRepDto(emp.getId(), emp.getUser().getFullName(), emp.getJobTitle(),
                            wonDeals.size(), rev, emp.getMonthlyTarget(), attainment);
                })
                .sorted(Comparator.comparing(TopRepDto::revenueGenerated).reversed())
                .limit(5)
                .toList();
    }

    private ActivityItemDto toActivityItem(Activity a) {
        String related = a.getCustomer() != null
                ? a.getCustomer().getFirstName() + " " + a.getCustomer().getLastName()
                : (a.getLead() != null ? a.getLead().getName() : (a.getDeal() != null ? a.getDeal().getTitle() : "General"));
        return new ActivityItemDto(
                a.getId(),
                a.getType(),
                a.getSubject(),
                a.getDescription(),
                a.getActivityDate().toString(),
                a.getPerformedBy() != null ? a.getPerformedBy().getUser().getFullName() : "System",
                related
        );
    }
}
