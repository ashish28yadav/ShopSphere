package com.shopsphere.order.model;

import com.shopsphere.address.model.Address;
import com.shopsphere.common.model.AuditedEntity;
import com.shopsphere.common.model.OrderStatus;
import com.shopsphere.user.model.User;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "orders", uniqueConstraints = @UniqueConstraint(name = "uk_orders_number", columnNames = "order_number"),
    indexes = {
        @Index(name = "idx_orders_user_created", columnList = "user_id, created_at"),
        @Index(name = "idx_orders_status_created", columnList = "status, created_at")
    })
public class Order extends AuditedEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "order_number", nullable = false, length = 40, unique = true)
    private String orderNumber;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "address_id", nullable = false)
    private Address deliveryAddress;

    @Column(name = "address_snapshot", nullable = false, length = 1200)
    private String addressSnapshot;

    @Column(name = "delivery_recipient_name", nullable = false, length = 120)
    private String deliveryRecipientName;

    @Column(name = "delivery_address_line1", nullable = false, length = 180)
    private String deliveryAddressLine1;

    @Column(name = "delivery_address_line2", length = 180)
    private String deliveryAddressLine2;

    @Column(name = "delivery_city", nullable = false, length = 100)
    private String deliveryCity;

    @Column(name = "delivery_region", nullable = false, length = 100)
    private String deliveryRegion;

    @Column(name = "delivery_postal_code", nullable = false, length = 20)
    private String deliveryPostalCode;

    @Column(name = "delivery_country", nullable = false, length = 2)
    private String deliveryCountry;

    @Column(name = "delivery_phone", nullable = false, length = 32)
    private String deliveryPhone;

    @NotNull
    @DecimalMin(value = "0.00")
    @Column(name = "subtotal_amount", nullable = false, precision = 12, scale = 2)
    private BigDecimal subtotalAmount;

    @NotNull
    @DecimalMin(value = "0.00")
    @Column(name = "discount_amount", nullable = false, precision = 12, scale = 2)
    private BigDecimal discountAmount;

    @NotNull
    @DecimalMin(value = "0.00")
    @Column(name = "delivery_amount", nullable = false, precision = 12, scale = 2)
    private BigDecimal deliveryAmount;

    @NotNull
    @DecimalMin(value = "0.00")
    @Column(name = "tax_amount", nullable = false, precision = 12, scale = 2)
    private BigDecimal taxAmount;

    @NotNull
    @DecimalMin(value = "0.00")
    @Column(name = "total_amount", nullable = false, precision = 12, scale = 2)
    private BigDecimal totalAmount;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    private OrderStatus status = OrderStatus.PENDING;

    @Column(name = "inventory_reservation_active", nullable = false)
    private boolean inventoryReservationActive;

    @Column(name = "reservation_expires_at")
    private Instant reservationExpiresAt;

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<OrderItem> items = new ArrayList<>();

    @OneToOne(mappedBy = "order", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
    private Payment payment;
}
