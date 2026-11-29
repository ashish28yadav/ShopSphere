package com.shopsphere.order.controller;

import com.shopsphere.order.dto.PaymentResponse;
import com.shopsphere.order.dto.PaymentIntentResponse;
import com.shopsphere.order.service.PaymentService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import java.security.Principal;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Validated
@RestController
@RequestMapping("/api/v1/payments")
@Tag(name = "Payments", description = "Stripe test-mode payments and signed webhook events")
public class PaymentController {
    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    @GetMapping("/orders/{orderId}")
    @Operation(summary = "Get payment status for an owned order")
    @SecurityRequirement(name = "bearerAuth")
    public PaymentResponse findByOrder(Principal principal, @PathVariable @Positive Long orderId) {
        return paymentService.findByOrder(principal.getName(), orderId);
    }

    @PostMapping("/orders/{orderId}/intent")
    @Operation(summary = "Create or retrieve a Stripe payment intent for an owned order")
    @SecurityRequirement(name = "bearerAuth")
    public PaymentIntentResponse createIntent(Principal principal, @PathVariable @Positive Long orderId) {
        return paymentService.createIntent(principal.getName(), orderId);
    }

    @PostMapping("/webhooks/stripe")
    @Operation(summary = "Receive a signed Stripe webhook event")
    public ResponseEntity<Void> stripeWebhook(
        @RequestBody String payload,
        @RequestHeader("Stripe-Signature") @NotBlank String signature
    ) {
        paymentService.receiveStripeWebhook(payload, signature);
        return ResponseEntity.status(HttpStatus.OK).build();
    }
}
