package com.shopsphere.admin.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record AdminDashboardResponse(
    BigDecimal totalSales,
    long totalOrders,
    long totalCustomers,
    long totalProducts,
    List<RevenuePoint> revenue,
    List<RecentOrder> recentOrders
) {
    public record RevenuePoint(LocalDate date, BigDecimal amount) {
    }

    public record RecentOrder(
        Long id,
        String orderNumber,
        String customerName,
        String customerEmail,
        String status,
        BigDecimal total,
        long itemCount,
        java.time.Instant createdAt
    ) {
    }
}
