package com.nexus.crm.dto.auth;

public record AuthResponse(
        String accessToken,
        String tokenType,
        UserProfileDto user
) {
    public AuthResponse(String accessToken, UserProfileDto user) {
        this(accessToken, "Bearer", user);
    }
}
