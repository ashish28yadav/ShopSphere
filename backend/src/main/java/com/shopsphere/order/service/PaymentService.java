package com.shopsphere.order.service;

import com.shopsphere.catalog.model.Product;
import com.shopsphere.catalog.repository.ProductRepository;
import com.shopsphere.catalog.service.InventoryMovementService;
import com.shopsphere.common.exception.BadRequestException;
import com.shopsphere.common.exception.ConflictException;
import com.shopsphere.common.exception.PaymentProviderException;
import com.shopsphere.common.exception.ResourceNotFoundException;
import com.shopsphere.common.model.OrderStatus;
import com.shopsphere.common.model.PaymentMethod;
import com.shopsphere.common.model.PaymentStatus;
import com.shopsphere.order.dto.PaymentIntentResponse;
import com.shopsphere.order.dto.PaymentResponse;
import com.shopsphere.order.model.Order;
import com.shopsphere.order.model.OrderItem;
import com.shopsphere.order.model.Payment;
import com.shopsphere.order.repository.OrderRepository;
import com.shopsphere.order.repository.PaymentRepository;
import com.shopsphere.user.repository.UserRepository;
import com.stripe.exception.StripeException;
import com.stripe.model.Event;
import com.stripe.model.PaymentIntent;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.Comparator;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PaymentService {
    private static final Logger LOGGER = LoggerFactory.getLogger(PaymentService.class);
    private final PaymentRepository paymentRepository;
    private final OrderRepository orderRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;
    private final InventoryMovementService inventoryMovementService;
    private final StripePaymentGateway stripe;
    private final JdbcTemplate jdbcTemplate;
    private final long reservationMinutes;

    public PaymentService(
        PaymentRepository paymentRepository,
        OrderRepository orderRepository,
        ProductRepository productRepository,
        UserRepository userRepository,
        InventoryMovementService inventoryMovementService,
        StripePaymentGateway stripe,
        JdbcTemplate jdbcTemplate,
        @Value("${app.inventory.reservation-minutes:30}") long reservationMinutes
    ) {
        this.paymentRepository = paymentRepository;
        this.orderRepository = orderRepository;
        this.productRepository = productRepository;
        this.userRepository = userRepository;
        this.inventoryMovementService = inventoryMovementService;
        this.stripe = stripe;
        this.jdbcTemplate = jdbcTemplate;
        this.reservationMinutes = reservationMinutes;
    }

    @Transactional
    public PaymentIntentResponse createIntent(String email, Long orderId) {
        Long userId = requireUserId(email);
        Payment payment = paymentRepository.findByOrderAndUserForUpdate(orderId, userId)
            .orElseThrow(() -> new ResourceNotFoundException("Payment not found."));
        Order order = payment.getOrder();
        if (payment.getMethod() == PaymentMethod.CASH_ON_DELIVERY) {
            throw new BadRequestException("Cash on delivery does not use a Stripe PaymentIntent.");
        }
        if (payment.getStatus() == PaymentStatus.CAPTURED) {
            return intentResponse(order, payment, null, "succeeded");
        }
        if (order.getStatus() != OrderStatus.PENDING || !order.isInventoryReservationActive()) {
            throw new ConflictException("This order is no longer available for payment.");
        }
        if (order.getReservationExpiresAt() != null && order.getReservationExpiresAt().isBefore(Instant.now())) {
            throw new ConflictException("The inventory reservation expired. Place a new order to continue.");
        }

        try {
            PaymentIntent intent;
            if (payment.getProviderReference() == null) {
                String key = "shopsphere-order-" + order.getId() + "-payment-" + payment.getId();
                intent = stripe.createIntent(toMinorUnits(payment.getAmount()), order.getId(), payment.getId(), key);
                payment.setProviderReference(intent.getId());
                paymentRepository.flush();
            } else {
                intent = stripe.retrieveIntent(payment.getProviderReference());
            }

            if ("succeeded".equals(intent.getStatus())) {
                applySucceeded(payment, intent);
                return intentResponse(order, payment, null, intent.getStatus());
            }
            if ("canceled".equals(intent.getStatus())) {
                releaseReservation(order, payment, PaymentStatus.CANCELLED, "Stripe payment intent was canceled.");
                return intentResponse(order, payment, null, intent.getStatus());
            }
            if (payment.getStatus() == PaymentStatus.FAILED) payment.setStatus(PaymentStatus.PENDING);
            return intentResponse(order, payment, intent.getClientSecret(), intent.getStatus());
        } catch (StripeException exception) {
            throw new PaymentProviderException("Stripe could not prepare the test payment. Please retry.", exception);
        }
    }

    @Transactional
    public PaymentResponse findByOrder(String email, Long orderId) {
        Long userId = requireUserId(email);
        Payment payment = paymentRepository.findByOrderAndUserForUpdate(orderId, userId)
            .orElseThrow(() -> new ResourceNotFoundException("Payment not found."));
        refreshProviderStatus(payment);
        return toResponse(payment);
    }

    private void refreshProviderStatus(Payment payment) {
        if (payment.getProviderReference() == null ||
            payment.getStatus() == PaymentStatus.CAPTURED ||
            payment.getStatus() == PaymentStatus.CANCELLED) return;

        try {
            PaymentIntent intent = stripe.retrieveIntent(payment.getProviderReference());
            verifyIntentAmount(payment, intent);
            switch (intent.getStatus()) {
                case "succeeded" -> applySucceeded(payment, intent);
                case "canceled" -> releaseReservation(
                    payment.getOrder(), payment, PaymentStatus.CANCELLED, "Stripe payment intent was canceled."
                );
                default -> { }
            }
        } catch (StripeException exception) {
            throw new PaymentProviderException("Stripe could not refresh the payment status. Please retry.", exception);
        }
    }

    @Transactional
    public PaymentResponse cancelOrder(String email, Long orderId) {
        Long userId = requireUserId(email);
        Order order = orderRepository.findByIdAndUserIdForUpdate(orderId, userId)
            .orElseThrow(() -> new ResourceNotFoundException("Order not found."));
        Payment payment = paymentRepository.findByOrderAndUserForUpdate(orderId, userId)
            .orElseThrow(() -> new ResourceNotFoundException("Payment not found."));
        if (payment.getStatus() == PaymentStatus.CAPTURED || order.getStatus() != OrderStatus.PENDING) {
            throw new ConflictException("Only unpaid pending orders can be canceled. Contact support for paid orders.");
        }
        cancelPendingOrder(order, payment);
        return toResponse(payment);
    }

    @Transactional
    public void receiveStripeWebhook(String payload, String signature) {
        Event event;
        try {
            event = stripe.verifyWebhook(payload, signature);
        } catch (StripePaymentGateway.InvalidStripeWebhookException exception) {
            throw exception;
        }

        int inserted = jdbcTemplate.update("""
            INSERT INTO stripe_webhook_events (event_id, event_type, received_at)
            VALUES (?, ?, CURRENT_TIMESTAMP)
            ON CONFLICT (event_id) DO NOTHING
            """, event.getId(), event.getType());
        if (inserted == 0) return;

        if (!event.getType().startsWith("payment_intent.")) return;
        Object stripeObject = event.getDataObjectDeserializer().getObject().orElse(null);
        if (!(stripeObject instanceof PaymentIntent intent)) {
            throw new BadRequestException("Stripe webhook did not contain a supported payment intent.");
        }
        Payment payment = paymentRepository.findByProviderReferenceForUpdate(intent.getId())
            .orElseThrow(() -> new ResourceNotFoundException("Payment for Stripe intent was not found."));
        verifyIntentAmount(payment, intent);

        switch (event.getType()) {
            case "payment_intent.succeeded" -> applySucceeded(payment, intent);
            case "payment_intent.payment_failed" -> applyFailed(payment, intent);
            case "payment_intent.canceled" -> releaseReservation(
                payment.getOrder(), payment, PaymentStatus.CANCELLED, "Stripe payment intent was canceled."
            );
            default -> LOGGER.debug("Ignoring verified Stripe event type {}", event.getType());
        }
    }

    @Transactional
    public void expireReservation(Long orderId) {
        Order order = orderRepository.findByIdForUpdate(orderId).orElse(null);
        if (order == null || !order.isInventoryReservationActive() || order.getStatus() != OrderStatus.PENDING ||
            order.getReservationExpiresAt() == null || order.getReservationExpiresAt().isAfter(Instant.now())) return;
        Payment payment = paymentRepository.findByOrderAndUserForUpdate(orderId, order.getUser().getId())
            .orElseThrow(() -> new ResourceNotFoundException("Payment for expired order was not found."));
        cancelPendingOrder(order, payment);
    }

    private void cancelPendingOrder(Order order, Payment payment) {
        if (payment.getProviderReference() != null) {
            try {
                PaymentIntent intent = stripe.retrieveIntent(payment.getProviderReference());
                if ("succeeded".equals(intent.getStatus())) {
                    applySucceeded(payment, intent);
                    return;
                }
                if (!"canceled".equals(intent.getStatus())) {
                    intent = stripe.cancelIntent(payment.getProviderReference());
                }
                if ("succeeded".equals(intent.getStatus())) {
                    applySucceeded(payment, intent);
                    return;
                }
            } catch (StripeException exception) {
                throw new PaymentProviderException("Stripe could not confirm cancellation. Inventory remains reserved.", exception);
            }
        }
        releaseReservation(order, payment, PaymentStatus.CANCELLED, "Unpaid order canceled; reserved inventory released.");
    }

    private void applySucceeded(Payment payment, PaymentIntent intent) {
        verifyIntentAmount(payment, intent);
        Order order = payment.getOrder();
        if (payment.getStatus() == PaymentStatus.CAPTURED) return;
        if (payment.getStatus() == PaymentStatus.CANCELLED || order.getStatus() == OrderStatus.CANCELLED) {
            LOGGER.error("Stripe reported success for canceled ShopSphere order {}", order.getOrderNumber());
            throw new ConflictException("Payment succeeded for a canceled order; manual reconciliation is required.");
        }
        payment.setStatus(PaymentStatus.CAPTURED);
        order.setStatus(OrderStatus.CONFIRMED);
        order.setInventoryReservationActive(false);
        order.setReservationExpiresAt(null);
    }

    private void applyFailed(Payment payment, PaymentIntent intent) {
        verifyIntentAmount(payment, intent);
        if (payment.getStatus() == PaymentStatus.PENDING) {
            payment.setStatus(PaymentStatus.FAILED);
        }
    }

    private void releaseReservation(Order order, Payment payment, PaymentStatus terminalPaymentStatus, String note) {
        if (order.getStatus() == OrderStatus.CONFIRMED || payment.getStatus() == PaymentStatus.CAPTURED) {
            throw new ConflictException("Paid order inventory cannot be released without a refund.");
        }
        if (order.isInventoryReservationActive()) {
            for (OrderItem item : order.getItems().stream()
                .sorted(Comparator.comparing(orderItem -> orderItem.getProduct().getId())).toList()) {
                Product product = productRepository.findByIdForUpdate(item.getProduct().getId())
                    .orElseThrow(() -> new ResourceNotFoundException("A reserved product no longer exists."));
                int restoredStock = Math.addExact(product.getStockQuantity(), item.getQuantity());
                product.setStockQuantity(restoredStock);
                productRepository.flush();
                inventoryMovementService.record(
                    product.getId(), order.getId(), null, "ORDER_RELEASED", item.getQuantity(),
                    restoredStock, note + " Order " + order.getOrderNumber()
                );
            }
            order.setInventoryReservationActive(false);
        }
        order.setReservationExpiresAt(null);
        order.setStatus(OrderStatus.CANCELLED);
        payment.setStatus(terminalPaymentStatus);
    }

    private void verifyIntentAmount(Payment payment, PaymentIntent intent) {
        long expectedAmount = toMinorUnits(payment.getAmount());
        if (!payment.getProviderReference().equals(intent.getId()) ||
            intent.getAmount() == null || intent.getAmount() != expectedAmount ||
            !stripe.currency().equalsIgnoreCase(intent.getCurrency())) {
            throw new ConflictException("Stripe payment details do not match the ShopSphere order.");
        }
        Map<String, String> metadata = intent.getMetadata();
        if (metadata == null ||
            !payment.getOrder().getId().toString().equals(metadata.get("shopsphere_order_id")) ||
            !payment.getId().toString().equals(metadata.get("shopsphere_payment_id"))) {
            throw new ConflictException("Stripe payment metadata does not match the ShopSphere order.");
        }
    }

    private long toMinorUnits(BigDecimal amount) {
        return amount.setScale(2, RoundingMode.UNNECESSARY).movePointRight(2).longValueExact();
    }

    private Long requireUserId(String email) {
        return userRepository.findByEmailIgnoreCase(email)
            .orElseThrow(() -> new ResourceNotFoundException("User not found."))
            .getId();
    }

    private PaymentIntentResponse intentResponse(Order order, Payment payment, String clientSecret, String status) {
        return new PaymentIntentResponse(
            order.getId(), payment.getProviderReference(), clientSecret, stripe.publishableKey(),
            status, payment.getAmount(), stripe.currency()
        );
    }

    private PaymentResponse toResponse(Payment payment) {
        return new PaymentResponse(
            payment.getId(),
            payment.getOrder().getId(),
            payment.getOrder().getOrderNumber(),
            payment.getMethod(),
            payment.getStatus(),
            payment.getAmount(),
            payment.getProviderReference(),
            payment.getCreatedAt()
        );
    }
}
