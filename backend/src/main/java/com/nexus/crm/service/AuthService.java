package com.nexus.crm.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.nexus.crm.dto.auth.*;
import com.nexus.crm.entity.Employee;
import com.nexus.crm.entity.PasswordResetToken;
import com.nexus.crm.entity.Role;
import com.nexus.crm.entity.User;
import com.nexus.crm.exception.BadRequestException;
import com.nexus.crm.exception.ResourceNotFoundException;
import com.nexus.crm.repository.DepartmentRepository;
import com.nexus.crm.repository.EmployeeRepository;
import com.nexus.crm.repository.PasswordResetTokenRepository;
import com.nexus.crm.repository.RoleRepository;
import com.nexus.crm.repository.UserRepository;
import com.nexus.crm.security.JwtTokenProvider;
import com.nexus.crm.security.UserPrincipal;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class AuthService {

    private final AuthenticationManager authenticationManager;
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final EmployeeRepository employeeRepository;
    private final DepartmentRepository departmentRepository;
    private final PasswordResetTokenRepository resetTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;
    private final ObjectMapper objectMapper;

    public AuthService(
            AuthenticationManager authenticationManager,
            UserRepository userRepository,
            RoleRepository roleRepository,
            EmployeeRepository employeeRepository,
            DepartmentRepository departmentRepository,
            PasswordResetTokenRepository resetTokenRepository,
            PasswordEncoder passwordEncoder,
            JwtTokenProvider jwtTokenProvider,
            ObjectMapper objectMapper
    ) {
        this.authenticationManager = authenticationManager;
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.employeeRepository = employeeRepository;
        this.departmentRepository = departmentRepository;
        this.resetTokenRepository = resetTokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtTokenProvider = jwtTokenProvider;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public AuthResponse login(LoginRequest request) {
        Authentication auth = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.email().trim().toLowerCase(), request.password())
        );
        UserPrincipal principal = (UserPrincipal) auth.getPrincipal();
        User user = userRepository.findById(principal.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User", principal.getId()));
        user.setLastLoginAt(Instant.now());
        userRepository.save(user);

        String token = jwtTokenProvider.generateToken(principal);
        return new AuthResponse(token, toProfileDto(user));
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();
        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new BadRequestException("An account with this email already exists");
        }

        // Public self-registration is restricted to standard operational roles
        String requestedRole = (request.roleName() != null && request.roleName().equalsIgnoreCase("SUPPORT_EXECUTIVE"))
                ? "SUPPORT_EXECUTIVE"
                : "SALES_REP";
        Role role = roleRepository.findByName(requestedRole)
                .orElseThrow(() -> new ResourceNotFoundException("Default role not configured: " + requestedRole));

        User user = new User();
        user.setFullName(request.fullName().trim());
        user.setEmail(normalizedEmail);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setRole(role);
        user.setActive(true);
        user.setLastLoginAt(Instant.now());
        user = userRepository.save(user);

        Employee employee = new Employee();
        employee.setUser(user);
        employee.setJobTitle(request.jobTitle() != null && !request.jobTitle().isBlank()
                ? request.jobTitle().trim()
                : (requestedRole.equals("SUPPORT_EXECUTIVE") ? "Support Executive" : "Sales Representative"));
        employee.setPhone(request.phone());
        employee.setHireDate(LocalDate.now());
        employee.setMonthlyTarget(new BigDecimal("25000.00"));
        employee.setStatus("ACTIVE");
        departmentRepository.findByNameAndDeletedFalse(requestedRole.equals("SUPPORT_EXECUTIVE") ? "Customer Support" : "Enterprise Sales")
                .ifPresent(employee::setDepartment);
        employeeRepository.save(employee);

        UserPrincipal principal = new UserPrincipal(user);
        String token = jwtTokenProvider.generateToken(principal);
        return new AuthResponse(token, toProfileDto(user));
    }

    @Transactional
    public Map<String, String> forgotPassword(ForgotPasswordRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();
        var userOpt = userRepository.findByEmailAndDeletedFalse(normalizedEmail);
        if (userOpt.isEmpty()) {
            return Map.of("message", "If an account exists for that email, a password reset token has been generated.");
        }
        User user = userOpt.get();
        PasswordResetToken resetToken = new PasswordResetToken();
        resetToken.setUser(user);
        resetToken.setToken(UUID.randomUUID().toString());
        resetToken.setExpiresAt(Instant.now().plus(30, ChronoUnit.MINUTES));
        resetTokenRepository.save(resetToken);

        return Map.of(
                "message", "Password reset instructions generated.",
                "resetToken", resetToken.getToken()
        );
    }

    @Transactional
    public Map<String, String> resetPassword(ResetPasswordRequest request) {
        PasswordResetToken resetToken = resetTokenRepository.findByTokenAndUsedFalse(request.token().trim())
                .orElseThrow(() -> new BadRequestException("Invalid or expired password reset token"));

        if (resetToken.getExpiresAt().isBefore(Instant.now())) {
            throw new BadRequestException("Password reset token has expired");
        }

        User user = resetToken.getUser();
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);

        resetToken.setUsed(true);
        resetTokenRepository.save(resetToken);

        return Map.of("message", "Password has been reset successfully. You can now sign in.");
    }

    @Transactional(readOnly = true)
    public UserProfileDto getCurrentProfile(Long userId) {
        User user = userRepository.findById(userId)
                .filter(u -> !u.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("User", userId));
        return toProfileDto(user);
    }

    public UserProfileDto toProfileDto(User user) {
        Employee emp = employeeRepository.findByUserIdAndDeletedFalse(user.getId()).orElse(null);
        List<String> permissions = parsePermissions(user.getRole().getPermissionsJson());
        return new UserProfileDto(
                user.getId(),
                emp != null ? emp.getId() : null,
                user.getFullName(),
                user.getEmail(),
                user.getRole().getName(),
                user.getRole().getDisplayName(),
                emp != null && emp.getDepartment() != null ? emp.getDepartment().getName() : null,
                emp != null ? emp.getJobTitle() : user.getRole().getDisplayName(),
                user.getAvatarUrl(),
                user.isActive(),
                user.getLastLoginAt(),
                permissions
        );
    }

    private List<String> parsePermissions(String json) {
        if (json == null || json.isBlank()) {
            return Collections.emptyList();
        }
        try {
            return objectMapper.readValue(json, new TypeReference<>() {});
        } catch (Exception e) {
            return Collections.emptyList();
        }
    }
}
