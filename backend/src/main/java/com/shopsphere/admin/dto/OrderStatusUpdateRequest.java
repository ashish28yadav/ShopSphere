package com.shopsphere.admin.dto;

import com.shopsphere.common.model.OrderStatus;
import jakarta.validation.constraints.NotNull;

public record OrderStatusUpdateRequest(@NotNull OrderStatus status) {
}
