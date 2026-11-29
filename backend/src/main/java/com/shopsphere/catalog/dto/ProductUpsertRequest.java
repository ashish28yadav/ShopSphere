package com.shopsphere.catalog.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.List;

public record ProductUpsertRequest(
    @NotBlank @Size(max = 40) String sku,
    @NotBlank @Size(max = 180) String name,
    @NotBlank @Size(max = 12000) String description,
    @NotBlank @Size(max = 100) String brand,
    @NotNull @Positive Long categoryId,
    @NotNull @DecimalMin("0.00") BigDecimal price,
    @NotNull @DecimalMin("0.00") BigDecimal originalPrice,
    @NotNull @Min(0) Integer stockQuantity,
    Boolean active,
    @Size(max = 8) List<@NotBlank @Size(max = 2048) String> imageUrls
) {
}
