package com.shopsphere.catalog.dto;

import java.time.Instant;

public record AdminCategoryResponse(
    Long id,
    String name,
    String slug,
    String description,
    Long parentId,
    boolean active,
    Instant updatedAt
) {
}
