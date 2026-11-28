package com.shopsphere.user.dto;

import java.time.Instant;
import java.util.List;

public record UserProfileResponse(Long id, String fullName, String email, List<String> roles, Instant createdAt) {
}
