package com.shopsphere.admin.service;

import com.shopsphere.admin.dto.AdminDashboardResponse;
import com.shopsphere.admin.dto.AdminOrderProjection;
import com.shopsphere.admin.dto.RevenueRecordProjection;
import com.shopsphere.catalog.repository.ProductRepository;
import com.shopsphere.common.model.OrderStatus;
import com.shopsphere.order.repository.OrderRepository;
import com.shopsphere.user.repository.UserRepository;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminDashboardService {
    private static final List<OrderStatus> SALES_STATUSES = List.of(
        OrderStatus.CONFIRMED, OrderStatus.PROCESSING, OrderStatus.SHIPPED, OrderStatus.DELIVERED
    );
    private final OrderRepository orderRepository;
    private final UserRepository userRepository;
    private final ProductRepository productRepository;

    public AdminDashboardService(
        OrderRepository orderRepository,
        UserRepository userRepository,
        ProductRepository productRepository
    ) {
        this.orderRepository = orderRepository;
        this.userRepository = userRepository;
        this.productRepository = productRepository;
    }

    @Transactional(readOnly = true)
    public AdminDashboardResponse getDashboard() {
        LocalDate today = LocalDate.now(ZoneOffset.UTC);
        LocalDate firstDay = today.minusDays(13);
        Instant since = firstDay.atStartOfDay().toInstant(ZoneOffset.UTC);
        Map<LocalDate, BigDecimal> amountsByDate = new HashMap<>();
        for (RevenueRecordProjection record : orderRepository.findRevenueRecords(since, SALES_STATUSES)) {
            LocalDate date = record.getCreatedAt().atZone(ZoneOffset.UTC).toLocalDate();
            amountsByDate.merge(date, record.getAmount(), BigDecimal::add);
        }
        List<AdminDashboardResponse.RevenuePoint> revenue = new ArrayList<>(14);
        for (int day = 0; day < 14; day++) {
            LocalDate date = firstDay.plusDays(day);
            revenue.add(new AdminDashboardResponse.RevenuePoint(date, amountsByDate.getOrDefault(date, BigDecimal.ZERO)));
        }

        List<AdminDashboardResponse.RecentOrder> recentOrders = orderRepository.findAdminOrderRows(
                PageRequest.of(0, 7, Sort.by(Sort.Direction.DESC, "createdAt"))
            ).getContent().stream()
            .map(this::toRecentOrder)
            .toList();

        return new AdminDashboardResponse(
            orderRepository.sumSales(SALES_STATUSES),
            orderRepository.count(),
            userRepository.countCustomers(),
            productRepository.countByActiveTrue(),
            revenue,
            recentOrders
        );
    }

    private AdminDashboardResponse.RecentOrder toRecentOrder(AdminOrderProjection order) {
        return new AdminDashboardResponse.RecentOrder(
            order.getId(), order.getOrderNumber(), order.getCustomerName(), order.getCustomerEmail(),
            order.getStatus().name(), order.getTotal(), safeItemCount(order.getItemCount()), order.getCreatedAt()
        );
    }

    private long safeItemCount(Long itemCount) {
        return itemCount == null ? 0 : itemCount;
    }
}
