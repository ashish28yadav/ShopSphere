package com.shopsphere.cart.dto;

import java.math.BigDecimal;
import java.util.List;

public record CartResponse(
    Long id,
    List<CartLineResponse> items,
    int itemCount,
    BigDecimal originalSubtotal,
    BigDecimal productSavings,
    BigDecimal subtotal,
    BigDecimal delivery,
    BigDecimal estimatedTotal,
    BigDecimal amountUntilFreeDelivery
) {
    public record CartLineResponse(
        Long productId,
        String sku,
        String name,
        String brand,
        String category,
        String image,
        int quantity,
        int stockQuantity,
        BigDecimal unitPrice,
        BigDecimal originalUnitPrice,
        BigDecimal lineTotal,
        BigDecimal savings
    ) {
    }
}
