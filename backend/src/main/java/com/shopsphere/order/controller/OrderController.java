package com.shopsphere.order.controller;

import com.shopsphere.common.dto.PageResponse;
import com.shopsphere.order.dto.CreateOrderRequest;
import com.shopsphere.order.dto.OrderResponse;
import com.shopsphere.order.dto.PaymentResponse;
import com.shopsphere.order.service.OrderService;
import com.shopsphere.order.service.PaymentService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Positive;
import java.security.Principal;
import org.springframework.http.HttpStatus;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@Validated
@RestController
@RequestMapping("/api/v1/orders")
public class OrderController {
    private final OrderService orderService;
    private final PaymentService paymentService;

    public OrderController(OrderService orderService, PaymentService paymentService) {
        this.orderService = orderService;
        this.paymentService = paymentService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public OrderResponse create(Principal principal, @Valid @RequestBody CreateOrderRequest request) {
        return orderService.create(principal.getName(), request);
    }

    @GetMapping
    public PageResponse<OrderResponse> list(
        Principal principal,
        @RequestParam(defaultValue = "0") @Min(0) int page,
        @RequestParam(defaultValue = "10") @Min(1) @Max(50) int size
    ) {
        return orderService.list(principal.getName(), page, size);
    }

    @GetMapping("/{id}")
    public OrderResponse get(Principal principal, @PathVariable @Positive Long id) {
        return orderService.get(principal.getName(), id);
    }

    @PostMapping("/{id}/cancel")
    public PaymentResponse cancel(Principal principal, @PathVariable @Positive Long id) {
        return paymentService.cancelOrder(principal.getName(), id);
    }
}
