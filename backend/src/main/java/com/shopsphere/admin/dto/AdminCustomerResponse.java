package com.shopsphere.admin.dto;

import java.math.BigDecimal;
import java.time.Instant;

public record AdminCustomerResponse(
    Long id,
    String fullName,
    String email,
    Instant joinedAt,
    long totalOrders,
    BigDecimal totalSpend
) {
}
