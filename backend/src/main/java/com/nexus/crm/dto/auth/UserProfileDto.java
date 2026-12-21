package com.nexus.crm.dto.auth;

import java.time.Instant;
import java.util.List;

public record UserProfileDto(
        Long id,
        Long employeeId,
        String fullName,
        String email,
        String role,
        String roleDisplayName,
        String departmentName,
        String jobTitle,
        String avatarUrl,
        boolean active,
        Instant lastLoginAt,
        List<String> permissions
) {
}
