package com.shopsphere.order.controller;

import com.shopsphere.order.dto.PaymentResponse;
import com.shopsphere.order.service.PaymentService;
import jakarta.validation.constraints.Positive;
import java.security.Principal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Validated
@RestController
@RequestMapping("/api/v1/payments")
public class PaymentController {
    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    @GetMapping("/orders/{orderId}")
    public PaymentResponse findByOrder(Principal principal, @PathVariable @Positive Long orderId) {
        return paymentService.findByOrder(principal.getName(), orderId);
    }
}
