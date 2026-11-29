package com.shopsphere.admin.dto;

import com.shopsphere.common.model.OrderStatus;
import java.math.BigDecimal;
import java.time.Instant;

public interface AdminOrderProjection {
    Long getId();
    String getOrderNumber();
    String getCustomerName();
    String getCustomerEmail();
    OrderStatus getStatus();
    BigDecimal getTotal();
    Instant getCreatedAt();
    Long getItemCount();
}
