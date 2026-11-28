package com.shopsphere.order.repository;

import com.shopsphere.order.model.Order;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface OrderRepository extends JpaRepository<Order, Long> {
    Page<Order> findAllByUserId(Long userId, Pageable pageable);

    @EntityGraph(attributePaths = {"items", "items.product", "payment", "deliveryAddress"})
    Optional<Order> findByIdAndUser_Id(Long id, Long userId);
}
