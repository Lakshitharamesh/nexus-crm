package com.nexus.crm.dto.employee;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.LocalDate;

public class EmployeeDtos {

    public record EmployeeDto(
            Long id,
            Long userId,
            String fullName,
            String email,
            String role,
            String roleDisplayName,
            Long departmentId,
            String departmentName,
            String jobTitle,
            String phone,
            LocalDate hireDate,
            BigDecimal monthlyTarget,
            String status,
            boolean active,
            long assignedLeadsCount,
            long assignedCustomersCount,
            long wonDealsCount,
            BigDecimal revenueGenerated,
            long completedTasksCount
    ) {}

    public record CreateEmployeeRequest(
            @NotBlank(message = "Full name is required") String fullName,
            @NotBlank(message = "Email is required") @Email String email,
            @NotBlank(message = "Password is required") String password,
            @NotBlank(message = "Role is required") String roleName,
            Long departmentId,
            @NotBlank(message = "Job title is required") String jobTitle,
            String phone,
            LocalDate hireDate,
            @NotNull(message = "Monthly target is required") BigDecimal monthlyTarget
    ) {}

    public record UpdateEmployeeRequest(
            @NotBlank(message = "Full name is required") String fullName,
            @NotBlank(message = "Role is required") String roleName,
            Long departmentId,
            @NotBlank(message = "Job title is required") String jobTitle,
            String phone,
            BigDecimal monthlyTarget,
            String status,
            Boolean active
    ) {}

    public record DepartmentDto(Long id, String name, String description, Long managerId, String managerName) {}

    public record CreateDepartmentRequest(
            @NotBlank(message = "Department name is required") String name,
            String description,
            Long managerId
    ) {}
}
