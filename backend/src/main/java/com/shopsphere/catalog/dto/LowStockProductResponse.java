package com.shopsphere.catalog.dto;

public record LowStockProductResponse(
    Long id,
    String sku,
    String name,
    String brand,
    String category,
    int stockQuantity,
    int lowStockThreshold
) {
}
