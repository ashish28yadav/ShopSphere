package com.shopsphere.order.dto;

import com.shopsphere.common.model.PaymentMethod;
import com.shopsphere.common.model.PaymentStatus;
import java.math.BigDecimal;
import java.time.Instant;

public record PaymentResponse(
    Long id,
    Long orderId,
    String orderNumber,
    PaymentMethod method,
    PaymentStatus status,
    BigDecimal amount,
    String providerReference,
    Instant createdAt
) {
}
