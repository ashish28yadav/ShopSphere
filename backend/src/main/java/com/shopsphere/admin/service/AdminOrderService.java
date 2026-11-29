package com.shopsphere.admin.service;

import com.shopsphere.admin.dto.AdminOrderProjection;
import com.shopsphere.admin.dto.AdminOrderResponse;
import com.shopsphere.admin.dto.OrderStatusUpdateRequest;
import com.shopsphere.common.dto.PageResponse;
import com.shopsphere.common.exception.BadRequestException;
import com.shopsphere.common.exception.ResourceNotFoundException;
import com.shopsphere.common.model.OrderStatus;
import com.shopsphere.order.model.Order;
import com.shopsphere.order.repository.OrderRepository;
import java.util.Map;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminOrderService {
    private static final Map<OrderStatus, OrderStatus> NEXT_STATUS = Map.of(
        OrderStatus.CONFIRMED, OrderStatus.PROCESSING,
        OrderStatus.PROCESSING, OrderStatus.SHIPPED,
        OrderStatus.SHIPPED, OrderStatus.DELIVERED
    );
    private final OrderRepository orderRepository;

    public AdminOrderService(OrderRepository orderRepository) {
        this.orderRepository = orderRepository;
    }

    @Transactional(readOnly = true)
    public PageResponse<AdminOrderResponse> list(int page, int size) {
        return PageResponse.from(orderRepository.findAdminOrderRows(
            PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"))
        ).map(this::toResponse));
    }

    @Transactional
    public AdminOrderResponse updateStatus(Long orderId, OrderStatusUpdateRequest request) {
        Order order = orderRepository.findByIdForUpdate(orderId)
            .orElseThrow(() -> new ResourceNotFoundException("Order not found."));
        OrderStatus nextStatus = NEXT_STATUS.get(order.getStatus());
        if (nextStatus == null || request.status() != nextStatus) {
            throw new BadRequestException("Orders can only move forward through the fulfillment workflow.");
        }
        order.setStatus(nextStatus);
        orderRepository.flush();
        return new AdminOrderResponse(
            order.getId(), order.getOrderNumber(), order.getUser().getFullName(), order.getUser().getEmail(),
            order.getStatus(), order.getTotalAmount(),
            order.getItems().stream().mapToLong(item -> item.getQuantity()).sum(), order.getCreatedAt()
        );
    }

    private AdminOrderResponse toResponse(AdminOrderProjection order) {
        return new AdminOrderResponse(
            order.getId(), order.getOrderNumber(), order.getCustomerName(), order.getCustomerEmail(),
            order.getStatus(), order.getTotal(), order.getItemCount() == null ? 0 : order.getItemCount(),
            order.getCreatedAt()
        );
    }
}
