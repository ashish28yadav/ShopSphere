package com.shopsphere.order.controller;

import com.shopsphere.common.dto.PageResponse;
import com.shopsphere.order.dto.CreateOrderRequest;
import com.shopsphere.order.dto.OrderResponse;
import com.shopsphere.order.dto.PaymentResponse;
import com.shopsphere.order.service.OrderService;
import com.shopsphere.order.service.PaymentService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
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
@Tag(name = "Orders", description = "Create and manage the authenticated customer's orders")
@SecurityRequirement(name = "bearerAuth")
public class OrderController {
    private final OrderService orderService;
    private final PaymentService paymentService;

    public OrderController(OrderService orderService, PaymentService paymentService) {
        this.orderService = orderService;
        this.paymentService = paymentService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Create an order from the current cart")
    public OrderResponse create(Principal principal, @Valid @RequestBody CreateOrderRequest request) {
        return orderService.create(principal.getName(), request);
    }

    @GetMapping
    @Operation(summary = "List the current customer's orders")
    public PageResponse<OrderResponse> list(
        Principal principal,
        @RequestParam(defaultValue = "0") @Min(0) int page,
        @RequestParam(defaultValue = "10") @Min(1) @Max(50) int size
    ) {
        return orderService.list(principal.getName(), page, size);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get an owned order")
    public OrderResponse get(Principal principal, @PathVariable @Positive Long id) {
        return orderService.get(principal.getName(), id);
    }

    @PostMapping("/{id}/cancel")
    @Operation(summary = "Cancel an eligible owned order")
    public PaymentResponse cancel(Principal principal, @PathVariable @Positive Long id) {
        return paymentService.cancelOrder(principal.getName(), id);
    }
}
