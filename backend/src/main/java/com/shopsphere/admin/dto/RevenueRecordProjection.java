package com.shopsphere.admin.dto;

import java.math.BigDecimal;
import java.time.Instant;

public interface RevenueRecordProjection {
    Instant getCreatedAt();
    BigDecimal getAmount();
}
