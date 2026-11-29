package com.shopsphere.admin.dto;

import java.math.BigDecimal;
import java.time.Instant;

public interface AdminCustomerProjection {
    Long getId();
    String getFullName();
    String getEmail();
    Instant getCreatedAt();
    Long getOrderCount();
    BigDecimal getTotalSpend();
}
