package com.shopsphere.order.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.doReturn;

import com.shopsphere.catalog.repository.ProductRepository;
import com.shopsphere.catalog.service.InventoryMovementService;
import com.shopsphere.common.model.OrderStatus;
import com.shopsphere.common.model.PaymentMethod;
import com.shopsphere.common.model.PaymentStatus;
import com.shopsphere.order.model.Order;
import com.shopsphere.order.model.Payment;
import com.shopsphere.order.repository.OrderRepository;
import com.shopsphere.order.repository.PaymentRepository;
import com.shopsphere.user.model.User;
import com.shopsphere.user.repository.UserRepository;
import com.stripe.model.PaymentIntent;
import com.stripe.model.Event;
import com.stripe.model.EventDataObjectDeserializer;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.Optional;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;

class PaymentServiceTest {
    private PaymentRepository paymentRepository;
    private OrderRepository orderRepository;
    private UserRepository userRepository;
    private StripePaymentGateway stripe;
    private PaymentService paymentService;
    private Payment payment;
    private PaymentIntent intent;

    @BeforeEach
    void setUp() throws Exception {
        paymentRepository = mock(PaymentRepository.class);
        orderRepository = mock(OrderRepository.class);
        userRepository = mock(UserRepository.class);
        stripe = mock(StripePaymentGateway.class);
        payment = new Payment();
        payment.setId(22L);
        payment.setAmount(new BigDecimal("19.99"));
        payment.setMethod(PaymentMethod.CARD);
        payment.setStatus(PaymentStatus.PENDING);

        User user = new User();
        user.setId(7L);
        user.setEmail("customer@example.com");
        Order order = new Order();
        order.setId(11L);
        order.setOrderNumber("SS-TEST-ORDER");
        order.setUser(user);
        order.setStatus(OrderStatus.PENDING);
        order.setInventoryReservationActive(true);
        order.setReservationExpiresAt(Instant.now().plusSeconds(600));
        payment.setOrder(order);

        intent = mock(PaymentIntent.class);
        when(intent.getId()).thenReturn("pi_test_shopsphere");
        when(intent.getStatus()).thenReturn("requires_payment_method");
        when(intent.getClientSecret()).thenReturn("pi_test_shopsphere_secret");
        when(userRepository.findByEmailIgnoreCase("customer@example.com")).thenReturn(Optional.of(user));
        when(paymentRepository.findByOrderAndUserForUpdate(11L, 7L)).thenReturn(Optional.of(payment));
        when(stripe.createIntent(anyLong(), eq(11L), eq(22L), anyString())).thenReturn(intent);
        when(stripe.retrieveIntent("pi_test_shopsphere")).thenReturn(intent);
        when(stripe.publishableKey()).thenReturn("pk_test_public");
        when(stripe.currency()).thenReturn("inr");
        paymentService = new PaymentService(
            paymentRepository,
            orderRepository,
            mock(ProductRepository.class),
            userRepository,
            mock(InventoryMovementService.class),
            stripe,
            mock(JdbcTemplate.class),
            30
        );
    }

    @Test
    void createsPaymentIntentWithServerAmountAndReusesItOnRetry() throws Exception {
        var first = paymentService.createIntent("customer@example.com", 11L);
        var second = paymentService.createIntent("customer@example.com", 11L);

        assertEquals(11L, first.orderId());
        assertEquals("pi_test_shopsphere", first.paymentIntentId());
        assertEquals("pi_test_shopsphere_secret", first.clientSecret());
        assertEquals("pk_test_public", first.publishableKey());
        assertEquals(new BigDecimal("19.99"), first.amount());
        assertEquals(first.paymentIntentId(), second.paymentIntentId());
        verify(stripe).createIntent(1999L, 11L, 22L, "shopsphere-order-11-payment-22");
        verify(stripe).retrieveIntent("pi_test_shopsphere");
    }

    @Test
    void refreshesPaymentFromStripeWhenWebhookHasNotUpdatedLocalStatus() throws Exception {
        payment.setProviderReference("pi_test_shopsphere");
        when(intent.getStatus()).thenReturn("succeeded");
        when(intent.getAmount()).thenReturn(1999L);
        when(intent.getCurrency()).thenReturn("inr");
        when(intent.getMetadata()).thenReturn(Map.of(
            "shopsphere_order_id", "11",
            "shopsphere_payment_id", "22"
        ));

        var response = paymentService.findByOrder("customer@example.com", 11L);

        assertEquals(PaymentStatus.CAPTURED, response.status());
        assertEquals(OrderStatus.CONFIRMED, payment.getOrder().getStatus());
        assertEquals(false, payment.getOrder().isInventoryReservationActive());
        verify(stripe).retrieveIntent("pi_test_shopsphere");
    }

    @Test
    void neverCreatesStripeIntentForCashOnDelivery() throws Exception {
        payment.setMethod(PaymentMethod.CASH_ON_DELIVERY);

        org.junit.jupiter.api.Assertions.assertThrows(
            com.shopsphere.common.exception.BadRequestException.class,
            () -> paymentService.createIntent("customer@example.com", 11L)
        );

        verify(stripe, never()).createIntent(anyLong(), anyLong(), anyLong(), anyString());
    }

    @Test
    void duplicateSignedSuccessWebhookProcessesPaymentOnlyOnce() {
        payment.setProviderReference("pi_test_shopsphere");
        Event event = mock(Event.class);
        EventDataObjectDeserializer data = mock(EventDataObjectDeserializer.class);
        when(event.getId()).thenReturn("evt_test_once");
        when(event.getType()).thenReturn("payment_intent.succeeded");
        when(event.getDataObjectDeserializer()).thenReturn(data);
        when(data.getObject()).thenReturn(Optional.of(intent));
        when(intent.getAmount()).thenReturn(1999L);
        when(intent.getCurrency()).thenReturn("inr");
        when(intent.getMetadata()).thenReturn(Map.of(
            "shopsphere_order_id", "11",
            "shopsphere_payment_id", "22"
        ));
        JdbcTemplate jdbcTemplate = mock(JdbcTemplate.class);
        doReturn(1, 0).when(jdbcTemplate).update(anyString(), any(Object[].class));
        when(stripe.verifyWebhook("signed-body", "valid-test-signature")).thenReturn(event);
        when(paymentRepository.findByProviderReferenceForUpdate("pi_test_shopsphere")).thenReturn(Optional.of(payment));
        paymentService = new PaymentService(
            paymentRepository,
            orderRepository,
            mock(ProductRepository.class),
            userRepository,
            mock(InventoryMovementService.class),
            stripe,
            jdbcTemplate,
            30
        );

        paymentService.receiveStripeWebhook("signed-body", "valid-test-signature");
        paymentService.receiveStripeWebhook("signed-body", "valid-test-signature");

        assertEquals(PaymentStatus.CAPTURED, payment.getStatus());
        assertEquals(OrderStatus.CONFIRMED, payment.getOrder().getStatus());
        assertEquals(false, payment.getOrder().isInventoryReservationActive());
        verify(paymentRepository, times(1)).findByProviderReferenceForUpdate("pi_test_shopsphere");
    }
}
