package com.nexus.crm.service;

import com.nexus.crm.entity.Customer;
import com.nexus.crm.entity.Deal;
import com.nexus.crm.entity.Employee;
import com.nexus.crm.entity.Lead;
import com.nexus.crm.repository.CustomerRepository;
import com.nexus.crm.repository.DealRepository;
import com.nexus.crm.repository.EmployeeRepository;
import com.nexus.crm.repository.LeadRepository;
import org.apache.commons.csv.CSVFormat;
import org.apache.commons.csv.CSVPrinter;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.OutputStreamWriter;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.time.*;
import java.time.format.TextStyle;
import java.util.*;

@Service
public class ReportService {

    private final DealRepository dealRepository;
    private final LeadRepository leadRepository;
    private final CustomerRepository customerRepository;
    private final EmployeeRepository employeeRepository;

    public ReportService(
            DealRepository dealRepository,
            LeadRepository leadRepository,
            CustomerRepository customerRepository,
            EmployeeRepository employeeRepository
    ) {
        this.dealRepository = dealRepository;
        this.leadRepository = leadRepository;
        this.customerRepository = customerRepository;
        this.employeeRepository = employeeRepository;
    }

    public record MonthlyPoint(String month, BigDecimal revenue, BigDecimal forecast, long newCustomers) {}
    public record SourceAnalysisPoint(String source, long totalLeads, long convertedLeads, double conversionRate) {}
    public record WinLossSummary(long wonCount, BigDecimal wonValue, long lostCount, BigDecimal lostValue, long openCount, BigDecimal openWeightedForecast) {}
    public record EmployeePerfRow(String name, String department, long leadsAssigned, long dealsWon, BigDecimal revenue, BigDecimal target, double attainment) {}

    public record ReportsResponse(
            List<MonthlyPoint> monthlyRevenueAndAcquisition,
            List<SourceAnalysisPoint> leadSourceAnalysis,
            WinLossSummary winLossAnalysis,
            List<EmployeePerfRow> employeePerformance,
            double overallConversionRate
    ) {}

    @Transactional(readOnly = true)
    public ReportsResponse getReports(LocalDate startDate, LocalDate endDate) {
        Instant startInstant = startDate != null ? startDate.atStartOfDay(ZoneOffset.UTC).toInstant() : Instant.EPOCH;
        Instant endInstant = endDate != null ? endDate.plusDays(1).atStartOfDay(ZoneOffset.UTC).toInstant() : Instant.now().plusSeconds(86400);

        List<Deal> deals = dealRepository.findByDeletedFalseOrderByCreatedAtDesc().stream()
                .filter(d -> !d.getCreatedAt().isBefore(startInstant) && d.getCreatedAt().isBefore(endInstant))
                .toList();
        List<Lead> leads = leadRepository.findByDeletedFalseOrderByCreatedAtDesc().stream()
                .filter(l -> !l.getCreatedAt().isBefore(startInstant) && l.getCreatedAt().isBefore(endInstant))
                .toList();
        List<Customer> customers = customerRepository.findByDeletedFalseOrderByCreatedAtDesc().stream()
                .filter(c -> !c.getCreatedAt().isBefore(startInstant) && c.getCreatedAt().isBefore(endInstant))
                .toList();

        // Monthly revenue, forecast & customer acquisition (last 6 months)
        List<MonthlyPoint> monthly = new ArrayList<>();
        LocalDate now = LocalDate.now();
        for (int i = 5; i >= 0; i--) {
            YearMonth ym = YearMonth.from(now.minusMonths(i));
            String label = ym.getMonth().getDisplayName(TextStyle.SHORT, Locale.ENGLISH) + " " + String.valueOf(ym.getYear()).substring(2);

            BigDecimal rev = BigDecimal.ZERO;
            BigDecimal forecast = BigDecimal.ZERO;
            for (Deal d : deals) {
                Instant ref = d.getClosedAt() != null ? d.getClosedAt() : d.getCreatedAt();
                YearMonth dealYm = YearMonth.from(ref.atZone(ZoneOffset.UTC).toLocalDate());
                if (dealYm.equals(ym)) {
                    if (d.getStage().isClosedWon()) {
                        rev = rev.add(d.getAmount());
                    } else if (!d.getStage().isClosedLost()) {
                        forecast = forecast.add(d.getAmount().multiply(BigDecimal.valueOf(d.getProbability()))
                                .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP));
                    }
                }
            }
            long newCust = customers.stream()
                    .filter(c -> YearMonth.from(c.getCreatedAt().atZone(ZoneOffset.UTC).toLocalDate()).equals(ym))
                    .count();
            monthly.add(new MonthlyPoint(label, rev, forecast, newCust));
        }

        // Lead Source Analysis
        Map<String, List<Lead>> bySource = new LinkedHashMap<>();
        for (Lead l : leads) {
            bySource.computeIfAbsent(l.getSource(), k -> new ArrayList<>()).add(l);
        }
        List<SourceAnalysisPoint> sourceAnalysis = bySource.entrySet().stream()
                .map(e -> {
                    long total = e.getValue().size();
                    long conv = e.getValue().stream().filter(l -> "Converted".equalsIgnoreCase(l.getStatus())).count();
                    double rate = total > 0 ? Math.round((conv * 1000.0) / total) / 10.0 : 0.0;
                    return new SourceAnalysisPoint(e.getKey(), total, conv, rate);
                })
                .toList();

        // Win / Loss Analysis
        List<Deal> wonDeals = deals.stream().filter(d -> d.getStage().isClosedWon()).toList();
        List<Deal> lostDeals = deals.stream().filter(d -> d.getStage().isClosedLost()).toList();
        List<Deal> openDeals = deals.stream().filter(d -> !d.getStage().isClosedWon() && !d.getStage().isClosedLost()).toList();

        BigDecimal wonVal = wonDeals.stream().map(Deal::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal lostVal = lostDeals.stream().map(Deal::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal openForecast = openDeals.stream()
                .map(d -> d.getAmount().multiply(BigDecimal.valueOf(d.getProbability())).divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP))
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        WinLossSummary winLoss = new WinLossSummary(wonDeals.size(), wonVal, lostDeals.size(), lostVal, openDeals.size(), openForecast);

        // Employee performance
        List<Employee> employees = employeeRepository.findByDeletedFalseOrderByUserFullNameAsc();
        List<EmployeePerfRow> empPerf = employees.stream().map(emp -> {
            long empLeads = leads.stream().filter(l -> l.getAssignedTo() != null && l.getAssignedTo().getId().equals(emp.getId())).count();
            List<Deal> empWon = wonDeals.stream().filter(d -> d.getAssignedTo() != null && d.getAssignedTo().getId().equals(emp.getId())).toList();
            BigDecimal empRev = empWon.stream().map(Deal::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
            double att = emp.getMonthlyTarget() != null && emp.getMonthlyTarget().compareTo(BigDecimal.ZERO) > 0
                    ? empRev.multiply(BigDecimal.valueOf(100)).divide(emp.getMonthlyTarget(), 1, RoundingMode.HALF_UP).doubleValue()
                    : 0.0;
            return new EmployeePerfRow(emp.getUser().getFullName(),
                    emp.getDepartment() != null ? emp.getDepartment().getName() : "General",
                    empLeads, empWon.size(), empRev, emp.getMonthlyTarget(), att);
        }).toList();

        long convertedTotal = leads.stream().filter(l -> "Converted".equalsIgnoreCase(l.getStatus())).count();
        double convRate = leads.isEmpty() ? 0.0 : Math.round((convertedTotal * 1000.0) / leads.size()) / 10.0;

        return new ReportsResponse(monthly, sourceAnalysis, winLoss, empPerf, convRate);
    }

    @Transactional(readOnly = true)
    public byte[] exportReportsCsv(LocalDate startDate, LocalDate endDate) {
        ReportsResponse r = getReports(startDate, endDate);
        try (ByteArrayOutputStream out = new ByteArrayOutputStream();
             CSVPrinter printer = new CSVPrinter(new OutputStreamWriter(out, StandardCharsets.UTF_8),
                     CSVFormat.DEFAULT.builder().setHeader("Employee", "Department", "AssignedLeads", "DealsWon", "Revenue", "MonthlyTarget", "AttainmentPct").get())) {
            for (EmployeePerfRow row : r.employeePerformance()) {
                printer.printRecord(row.name(), row.department(), row.leadsAssigned(), row.dealsWon(), row.revenue(), row.target(), row.attainment());
            }
            printer.flush();
            return out.toByteArray();
        } catch (IOException e) {
            throw new RuntimeException("Failed to export report CSV", e);
        }
    }
}
