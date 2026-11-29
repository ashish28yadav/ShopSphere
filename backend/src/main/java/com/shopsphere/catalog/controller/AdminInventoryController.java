package com.shopsphere.catalog.controller;

import com.shopsphere.catalog.dto.LowStockProductResponse;
import com.shopsphere.catalog.dto.StockUpdateRequest;
import com.shopsphere.catalog.service.InventoryService;
import com.shopsphere.common.dto.PageResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import java.security.Principal;
import java.util.List;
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
@RequestMapping("/api/v1/admin/inventory")
@PreAuthorize("hasRole('ADMIN')")
@Tag(name = "Admin inventory", description = "Inspect stock and apply inventory adjustments")
@SecurityRequirement(name = "bearerAuth")
public class AdminInventoryController {
    private final InventoryService inventoryService;

    public AdminInventoryController(InventoryService inventoryService) {
        this.inventoryService = inventoryService;
    }

    @GetMapping
    @Operation(summary = "List inventory")
    public PageResponse<LowStockProductResponse> inventory(
        @RequestParam(defaultValue = "0") @Min(0) int page,
        @RequestParam(defaultValue = "50") @Min(1) @Max(100) int size
    ) {
        return inventoryService.findInventory(page, size);
    }

    @GetMapping("/low-stock")
    @Operation(summary = "List products below a stock threshold")
    public List<LowStockProductResponse> lowStock(
        @RequestParam(required = false) @Min(0) Integer threshold
    ) {
        return inventoryService.findLowStock(threshold);
    }

    @PatchMapping("/products/{productId}")
    @Operation(summary = "Adjust product stock")
    public LowStockProductResponse updateStock(
        Principal principal,
        @PathVariable @Min(1) Long productId,
        @Valid @RequestBody StockUpdateRequest request
    ) {
        return inventoryService.updateStock(principal.getName(), productId, request);
    }
}

