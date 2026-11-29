package com.shopsphere.order.service;

import com.shopsphere.common.exception.PaymentProviderException;
import com.shopsphere.order.repository.OrderRepository;
import java.time.Instant;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class InventoryReservationExpirationJob {
    private static final Logger LOGGER = LoggerFactory.getLogger(InventoryReservationExpirationJob.class);
    private final OrderRepository orderRepository;
    private final PaymentService paymentService;

    public InventoryReservationExpirationJob(
        OrderRepository orderRepository,
        PaymentService paymentService,
        @Value("${app.inventory.reservation-sweep-ms:60000}") long sweepDelayMs
    ) {
        if (sweepDelayMs < 1000) throw new IllegalArgumentException("Inventory reservation sweep must be at least one second.");
        this.orderRepository = orderRepository;
        this.paymentService = paymentService;
    }

    @Scheduled(fixedDelayString = "${app.inventory.reservation-sweep-ms:60000}")
    public void releaseExpiredReservations() {
        var expiredOrderIds = orderRepository.findExpiredReservationIds(Instant.now(), PageRequest.of(0, 100));
        for (Long orderId : expiredOrderIds) {
            try {
                paymentService.expireReservation(orderId);
            } catch (PaymentProviderException exception) {
                LOGGER.warn("Could not expire inventory reservation for order {} yet; it remains reserved.", orderId, exception);
            }
        }
    }
}
