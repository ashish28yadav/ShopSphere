package com.shopsphere.catalog.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record StockUpdateRequest(
    @NotNull @Min(0) Integer stockQuantity,
    @Size(max = 240) String note
) {
}
