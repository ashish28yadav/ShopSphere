package com.shopsphere.order.dto;

import com.shopsphere.common.model.OrderStatus;
import com.shopsphere.common.model.PaymentMethod;
import com.shopsphere.common.model.PaymentStatus;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public record OrderResponse(
    Long id,
    String orderNumber,
    OrderStatus status,
    BigDecimal subtotal,
    BigDecimal discount,
    BigDecimal delivery,
    BigDecimal tax,
    BigDecimal total,
    Instant createdAt,
    AddressSummary deliveryAddress,
    List<ItemSummary> items,
    PaymentSummary payment
) {
    public record AddressSummary(
        String recipientName,
        String addressLine1,
        String addressLine2,
        String city,
        String region,
        String postalCode,
        String country,
        String phone
    ) {
    }

    public record ItemSummary(Long productId, String name, String sku, BigDecimal unitPrice, BigDecimal originalUnitPrice, int quantity, BigDecimal lineTotal) {
    }

    public record PaymentSummary(PaymentMethod method, PaymentStatus status, BigDecimal amount) {
    }
}
