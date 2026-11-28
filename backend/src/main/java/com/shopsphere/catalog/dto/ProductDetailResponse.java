package com.shopsphere.catalog.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record ProductDetailResponse(
    Long id,
    String sku,
    String name,
    String description,
    String brand,
    Long categoryId,
    String category,
    BigDecimal price,
    BigDecimal originalPrice,
    BigDecimal rating,
    Integer reviewCount,
    Integer stockQuantity,
    List<ProductImageResponse> images,
    Instant createdAt,
    Instant updatedAt
) {
    public record ProductImageResponse(Long id, String url, String altText, Integer displayOrder) {
    }
}
