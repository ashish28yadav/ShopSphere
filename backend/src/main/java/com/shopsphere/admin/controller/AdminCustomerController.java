package com.shopsphere.admin.controller;

import com.shopsphere.admin.dto.AdminCustomerResponse;
import com.shopsphere.admin.service.AdminCustomerService;
import com.shopsphere.common.dto.PageResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@Validated
@RestController
@RequestMapping("/api/v1/admin/customers")
@PreAuthorize("hasRole('ADMIN')")
@Tag(name = "Admin customers", description = "Search customer accounts")
@SecurityRequirement(name = "bearerAuth")
public class AdminCustomerController {
    private final AdminCustomerService customerService;

    public AdminCustomerController(AdminCustomerService customerService) {
        this.customerService = customerService;
    }

    @GetMapping
    @Operation(summary = "Search and list customers")
    public PageResponse<AdminCustomerResponse> list(
        @RequestParam(required = false) @Size(max = 100) String search,
        @RequestParam(defaultValue = "0") @Min(0) int page,
        @RequestParam(defaultValue = "25") @Min(1) @Max(100) int size
    ) {
        return customerService.list(search, page, size);
    }
}
