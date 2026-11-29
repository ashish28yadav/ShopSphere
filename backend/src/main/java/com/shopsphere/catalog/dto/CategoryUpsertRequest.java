package com.shopsphere.catalog.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

public record CategoryUpsertRequest(
    @NotBlank @Size(max = 100) String name,
    @Size(max = 120) String slug,
    @Size(max = 500) String description,
    @Positive Long parentId
) {
}
