package com.shopsphere.admin.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.shopsphere.admin.dto.OrderStatusUpdateRequest;
import com.shopsphere.common.exception.BadRequestException;
import com.shopsphere.common.model.OrderStatus;
import com.shopsphere.order.model.Order;
import com.shopsphere.order.model.OrderItem;
import com.shopsphere.order.repository.OrderRepository;
import com.shopsphere.user.model.User;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class AdminOrderServiceTest {
    private OrderRepository orderRepository;
    private AdminOrderService orderService;
    private Order order;

    @BeforeEach
    void setUp() {
        orderRepository = mock(OrderRepository.class);
        orderService = new AdminOrderService(orderRepository);
        User customer = new User();
        customer.setFullName("Taylor Customer");
        customer.setEmail("taylor@example.com");
        OrderItem item = new OrderItem();
        item.setQuantity(2);
        order = new Order();
        order.setId(8L);
        order.setOrderNumber("SS-TEST-8");
        order.setUser(customer);
        order.setStatus(OrderStatus.CONFIRMED);
        order.setTotalAmount(new BigDecimal("49.95"));
        order.setCreatedAt(Instant.parse("2026-01-01T10:00:00Z"));
        order.setItems(List.of(item));
        when(orderRepository.findByIdForUpdate(8L)).thenReturn(Optional.of(order));
    }

    @Test
    void advancesConfirmedOrdersToProcessing() {
        var result = orderService.updateStatus(8L, new OrderStatusUpdateRequest(OrderStatus.PROCESSING));

        assertEquals(OrderStatus.PROCESSING, result.status());
        assertEquals("Taylor Customer", result.customerName());
        assertEquals(2, result.itemCount());
        verify(orderRepository).flush();
    }

    @Test
    void doesNotAllowPendingOrdersToSkipPaymentConfirmation() {
        order.setStatus(OrderStatus.PENDING);

        assertThrows(
            BadRequestException.class,
            () -> orderService.updateStatus(8L, new OrderStatusUpdateRequest(OrderStatus.PROCESSING))
        );
    }
}
