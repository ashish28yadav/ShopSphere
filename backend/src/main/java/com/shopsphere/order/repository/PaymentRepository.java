package com.shopsphere.order.repository;

import com.shopsphere.order.model.Payment;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PaymentRepository extends JpaRepository<Payment, Long> {
    Optional<Payment> findByOrder_IdAndOrder_User_Id(Long orderId, Long userId);
}
