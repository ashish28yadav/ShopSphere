package com.shopsphere.admin.controller;

import com.shopsphere.admin.dto.AdminOrderResponse;
import com.shopsphere.admin.dto.OrderStatusUpdateRequest;
import com.shopsphere.admin.service.AdminOrderService;
import com.shopsphere.common.dto.PageResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@Validated
@RestController
@RequestMapping("/api/v1/admin/orders")
@PreAuthorize("hasRole('ADMIN')")
@Tag(name = "Admin orders", description = "Browse orders and update fulfillment status")
@SecurityRequirement(name = "bearerAuth")
public class AdminOrderController {
    private final AdminOrderService orderService;

    public AdminOrderController(AdminOrderService orderService) {
        this.orderService = orderService;
    }

    @GetMapping
    @Operation(summary = "List all customer orders")
    public PageResponse<AdminOrderResponse> list(
        @RequestParam(defaultValue = "0") @Min(0) int page,
        @RequestParam(defaultValue = "25") @Min(1) @Max(100) int size
    ) {
        return orderService.list(page, size);
    }

    @PatchMapping("/{orderId}/status")
    @Operation(summary = "Update an order's fulfillment status")
    public AdminOrderResponse updateStatus(
        @PathVariable @Min(1) Long orderId,
        @Valid @RequestBody OrderStatusUpdateRequest request
    ) {
        return orderService.updateStatus(orderId, request);
    }
}
