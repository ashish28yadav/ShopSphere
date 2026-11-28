package com.shopsphere.order.repository;

import com.shopsphere.order.model.OrderItem;
import org.springframework.data.jpa.repository.JpaRepository;

public interface OrderItemRepository extends JpaRepository<OrderItem, Long> {
    boolean existsByOrder_User_IdAndProduct_Id(Long userId, Long productId);
}
