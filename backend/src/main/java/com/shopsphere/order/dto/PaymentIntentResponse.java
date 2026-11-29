package com.shopsphere.order.dto;

import java.math.BigDecimal;

public record PaymentIntentResponse(
    Long orderId,
    String paymentIntentId,
    String clientSecret,
    String publishableKey,
    String status,
    BigDecimal amount,
    String currency
) {
}
