package com.shopsphere.order.repository;

import com.shopsphere.order.model.Order;
import com.shopsphere.common.model.OrderStatus;
import com.shopsphere.admin.dto.AdminOrderProjection;
import com.shopsphere.admin.dto.RevenueRecordProjection;
import java.util.Optional;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;

public interface OrderRepository extends JpaRepository<Order, Long> {
    Page<Order> findAllByUserId(Long userId, Pageable pageable);
    boolean existsByDeliveryAddress_Id(Long addressId);

    @Query(value = """
        select o.id as id, o.orderNumber as orderNumber, u.fullName as customerName,
               u.email as customerEmail, o.status as status, o.totalAmount as total,
               o.createdAt as createdAt,
               (select coalesce(sum(i.quantity), 0) from OrderItem i where i.order.id = o.id) as itemCount
        from Order o join o.user u
        """,
        countQuery = "select count(o) from Order o")
    Page<AdminOrderProjection> findAdminOrderRows(Pageable pageable);

    @Query("select coalesce(sum(o.totalAmount), 0) from Order o where o.status in :statuses")
    BigDecimal sumSales(@Param("statuses") List<OrderStatus> statuses);

    @Query("""
        select o.createdAt as createdAt, o.totalAmount as amount
        from Order o
        where o.status in :statuses and o.createdAt >= :since
        """)
    List<RevenueRecordProjection> findRevenueRecords(
        @Param("since") Instant since,
        @Param("statuses") List<OrderStatus> statuses
    );

    @EntityGraph(attributePaths = {"items", "items.product", "payment", "deliveryAddress"})
    Optional<Order> findByIdAndUser_Id(Long id, Long userId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @EntityGraph(attributePaths = {"items", "items.product", "payment", "deliveryAddress", "user"})
    @Query("select o from Order o where o.id = :id and o.user.id = :userId")
    Optional<Order> findByIdAndUserIdForUpdate(@Param("id") Long id, @Param("userId") Long userId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @EntityGraph(attributePaths = {"items", "items.product", "payment", "deliveryAddress", "user"})
    @Query("select o from Order o where o.id = :id")
    Optional<Order> findByIdForUpdate(@Param("id") Long id);

    @Query("""
        select o.id from Order o
        where o.status = com.shopsphere.common.model.OrderStatus.PENDING
          and o.inventoryReservationActive = true
          and o.reservationExpiresAt <= :now
        order by o.reservationExpiresAt asc
        """)
    List<Long> findExpiredReservationIds(@Param("now") Instant now, org.springframework.data.domain.Pageable pageable);
}
