package com.shopsphere.order.repository;

import com.shopsphere.order.model.OrderItem;
import com.shopsphere.common.model.OrderStatus;
import com.shopsphere.common.model.PaymentStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface OrderItemRepository extends JpaRepository<OrderItem, Long> {
    @Query("""
        select case when count(item) > 0 then true else false end
        from OrderItem item
        join item.order order
        join order.payment payment
        where order.user.id = :userId
          and item.product.id = :productId
          and order.status <> :cancelled
          and payment.status = :captured
        """)
    boolean existsCapturedPurchase(
        @Param("userId") Long userId,
        @Param("productId") Long productId,
        @Param("cancelled") OrderStatus cancelled,
        @Param("captured") PaymentStatus captured
    );
}
