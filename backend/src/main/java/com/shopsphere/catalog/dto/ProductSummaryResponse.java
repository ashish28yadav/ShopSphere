package com.shopsphere.catalog.dto;

import java.math.BigDecimal;

public record ProductSummaryResponse(
    Long id,
    String sku,
    String name,
    String brand,
    String category,
    BigDecimal price,
    BigDecimal originalPrice,
    BigDecimal rating,
    Integer reviewCount,
    Integer stockQuantity,
    String image
) {
}
