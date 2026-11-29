package com.shopsphere.admin.dto;

import com.shopsphere.common.model.OrderStatus;
import java.math.BigDecimal;
import java.time.Instant;

public record AdminOrderResponse(
    Long id,
    String orderNumber,
    String customerName,
    String customerEmail,
    OrderStatus status,
    BigDecimal total,
    long itemCount,
    Instant createdAt
) {
}
