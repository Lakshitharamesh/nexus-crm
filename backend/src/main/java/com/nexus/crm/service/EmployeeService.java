package com.nexus.crm.service;

import com.nexus.crm.dto.employee.EmployeeDtos.*;
import com.nexus.crm.entity.*;
import com.nexus.crm.exception.BadRequestException;
import com.nexus.crm.exception.ResourceNotFoundException;
import com.nexus.crm.repository.*;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Service
public class EmployeeService {

    private final EmployeeRepository employeeRepository;
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final DepartmentRepository departmentRepository;
    private final LeadRepository leadRepository;
    private final CustomerRepository customerRepository;
    private final DealRepository dealRepository;
    private final TaskRepository taskRepository;
    private final PasswordEncoder passwordEncoder;

    public EmployeeService(
            EmployeeRepository employeeRepository,
            UserRepository userRepository,
            RoleRepository roleRepository,
            DepartmentRepository departmentRepository,
            LeadRepository leadRepository,
            CustomerRepository customerRepository,
            DealRepository dealRepository,
            TaskRepository taskRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.employeeRepository = employeeRepository;
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.departmentRepository = departmentRepository;
        this.leadRepository = leadRepository;
        this.customerRepository = customerRepository;
        this.dealRepository = dealRepository;
        this.taskRepository = taskRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional(readOnly = true)
    public Page<EmployeeDto> listEmployees(String search, Long departmentId, Pageable pageable) {
        String term = (search != null && !search.isBlank()) ? search.trim() : null;
        return employeeRepository.searchEmployees(term, departmentId, pageable).map(this::toDto);
    }

    @Transactional(readOnly = true)
    public List<EmployeeDto> listAllActive() {
        return employeeRepository.findByDeletedFalseOrderByUserFullNameAsc().stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional
    public EmployeeDto createEmployee(CreateEmployeeRequest req) {
        String email = req.email().trim().toLowerCase();
        if (userRepository.existsByEmail(email)) {
            throw new BadRequestException("A user with this email already exists");
        }
        Role role = roleRepository.findByName(req.roleName())
                .orElseThrow(() -> new ResourceNotFoundException("Role not found: " + req.roleName()));

        User user = new User();
        user.setFullName(req.fullName().trim());
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user.setRole(role);
        user.setActive(true);
        user = userRepository.save(user);

        Employee emp = new Employee();
        emp.setUser(user);
        if (req.departmentId() != null) {
            emp.setDepartment(departmentRepository.findById(req.departmentId())
                    .orElseThrow(() -> new ResourceNotFoundException("Department", req.departmentId())));
        }
        emp.setJobTitle(req.jobTitle().trim());
        emp.setPhone(req.phone());
        emp.setHireDate(req.hireDate() != null ? req.hireDate() : LocalDate.now());
        emp.setMonthlyTarget(req.monthlyTarget() != null ? req.monthlyTarget() : BigDecimal.ZERO);
        emp.setStatus("ACTIVE");
        emp = employeeRepository.save(emp);
        return toDto(emp);
    }

    @Transactional
    public EmployeeDto updateEmployee(Long id, UpdateEmployeeRequest req) {
        Employee emp = employeeRepository.findById(id)
                .filter(e -> !e.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Employee", id));
        Role role = roleRepository.findByName(req.roleName())
                .orElseThrow(() -> new ResourceNotFoundException("Role not found: " + req.roleName()));

        User user = emp.getUser();
        user.setFullName(req.fullName().trim());
        user.setRole(role);
        if (req.active() != null) {
            user.setActive(req.active());
        }
        userRepository.save(user);

        if (req.departmentId() != null) {
            emp.setDepartment(departmentRepository.findById(req.departmentId())
                    .orElseThrow(() -> new ResourceNotFoundException("Department", req.departmentId())));
        } else {
            emp.setDepartment(null);
        }
        emp.setJobTitle(req.jobTitle().trim());
        emp.setPhone(req.phone());
        if (req.monthlyTarget() != null) emp.setMonthlyTarget(req.monthlyTarget());
        if (req.status() != null) emp.setStatus(req.status());
        return toDto(employeeRepository.save(emp));
    }

    @Transactional
    public void deleteEmployee(Long id) {
        Employee emp = employeeRepository.findById(id)
                .filter(e -> !e.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Employee", id));
        emp.setDeleted(true);
        emp.getUser().setDeleted(true);
        emp.getUser().setActive(false);
        employeeRepository.save(emp);
    }

    @Transactional(readOnly = true)
    public List<DepartmentDto> listDepartments() {
        return departmentRepository.findByDeletedFalseOrderByNameAsc().stream()
                .map(d -> new DepartmentDto(
                        d.getId(),
                        d.getName(),
                        d.getDescription(),
                        d.getManager() != null ? d.getManager().getId() : null,
                        d.getManager() != null ? d.getManager().getUser().getFullName() : null
                ))
                .toList();
    }

    @Transactional
    public DepartmentDto createDepartment(CreateDepartmentRequest req) {
        if (departmentRepository.findByNameAndDeletedFalse(req.name().trim()).isPresent()) {
            throw new BadRequestException("Department '" + req.name().trim() + "' already exists");
        }
        Department d = new Department();
        d.setName(req.name().trim());
        d.setDescription(req.description());
        if (req.managerId() != null) {
            d.setManager(employeeRepository.findById(req.managerId())
                    .orElseThrow(() -> new ResourceNotFoundException("Employee", req.managerId())));
        }
        d = departmentRepository.save(d);
        return new DepartmentDto(d.getId(), d.getName(), d.getDescription(),
                d.getManager() != null ? d.getManager().getId() : null,
                d.getManager() != null ? d.getManager().getUser().getFullName() : null);
    }

    public EmployeeDto toDto(Employee emp) {
        long leadsCount = leadRepository.findByDeletedFalseOrderByCreatedAtDesc().stream()
                .filter(l -> l.getAssignedTo() != null && l.getAssignedTo().getId().equals(emp.getId()))
                .count();
        long custCount = customerRepository.findByDeletedFalseOrderByCreatedAtDesc().stream()
                .filter(c -> c.getAssignedManager() != null && c.getAssignedManager().getId().equals(emp.getId()))
                .count();
        List<Deal> wonDeals = dealRepository.findByDeletedFalseOrderByCreatedAtDesc().stream()
                .filter(d -> d.getAssignedTo() != null && d.getAssignedTo().getId().equals(emp.getId()) && d.getStage().isClosedWon())
                .toList();
        BigDecimal rev = wonDeals.stream().map(Deal::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
        long completedTasks = taskRepository.findByDeletedFalseOrderByDueDateAsc().stream()
                .filter(t -> t.getAssignedTo() != null && t.getAssignedTo().getId().equals(emp.getId()) && "COMPLETED".equals(t.getStatus()))
                .count();

        return new EmployeeDto(
                emp.getId(),
                emp.getUser().getId(),
                emp.getUser().getFullName(),
                emp.getUser().getEmail(),
                emp.getUser().getRole().getName(),
                emp.getUser().getRole().getDisplayName(),
                emp.getDepartment() != null ? emp.getDepartment().getId() : null,
                emp.getDepartment() != null ? emp.getDepartment().getName() : null,
                emp.getJobTitle(),
                emp.getPhone(),
                emp.getHireDate(),
                emp.getMonthlyTarget(),
                emp.getStatus(),
                emp.getUser().isActive(),
                leadsCount,
                custCount,
                wonDeals.size(),
                rev,
                completedTasks
        );
    }
}
