package com.shopsphere.order.dto;

import com.shopsphere.common.model.PaymentMethod;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record CreateOrderRequest(@NotNull @Positive Long addressId, @NotNull PaymentMethod paymentMethod) {
}
