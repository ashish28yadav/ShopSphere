package com.shopsphere.order.repository;

import com.shopsphere.order.model.Payment;
import java.util.Optional;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.repository.query.Param;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PaymentRepository extends JpaRepository<Payment, Long> {
    Optional<Payment> findByOrder_IdAndOrder_User_Id(Long orderId, Long userId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @EntityGraph(attributePaths = {"order", "order.user", "order.items", "order.items.product"})
    @Query("select p from Payment p where p.order.id = :orderId and p.order.user.id = :userId")
    Optional<Payment> findByOrderAndUserForUpdate(@Param("orderId") Long orderId, @Param("userId") Long userId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @EntityGraph(attributePaths = {"order", "order.user", "order.items", "order.items.product"})
    @Query("select p from Payment p where p.providerReference = :providerReference")
    Optional<Payment> findByProviderReferenceForUpdate(@Param("providerReference") String providerReference);
}
