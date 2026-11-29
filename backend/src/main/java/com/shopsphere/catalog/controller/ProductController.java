package com.shopsphere.catalog.controller;

import com.shopsphere.catalog.dto.CategoryResponse;
import com.shopsphere.catalog.dto.ProductDetailResponse;
import com.shopsphere.catalog.dto.ProductSummaryResponse;
import com.shopsphere.catalog.service.ProductService;
import com.shopsphere.common.dto.PageResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import java.math.BigDecimal;
import java.util.List;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@Validated
@RestController
@RequestMapping("/api/v1")
@Tag(name = "Catalog", description = "Public product, category, and brand browsing")
public class ProductController {
    private final ProductService productService;

    public ProductController(ProductService productService) {
        this.productService = productService;
    }

    @GetMapping("/products")
    @Operation(summary = "Search and filter active products")
    public PageResponse<ProductSummaryResponse> search(
        @RequestParam(required = false) String q,
        @RequestParam(required = false) Long categoryId,
        @RequestParam(required = false) List<String> brand,
        @RequestParam(required = false) @DecimalMin("0.00") BigDecimal minPrice,
        @RequestParam(required = false) @DecimalMin("0.00") BigDecimal maxPrice,
        @RequestParam(required = false) @DecimalMin("0.00") @DecimalMax("5.00") BigDecimal minimumRating,
        @RequestParam(defaultValue = "false") boolean inStock,
        @RequestParam(defaultValue = "0") @Min(0) int page,
        @RequestParam(defaultValue = "12") @Min(1) @Max(100) int size,
        @RequestParam(defaultValue = "createdAt") String sortBy,
        @RequestParam(defaultValue = "desc") String direction
    ) {
        return productService.search(q, categoryId, brand, minPrice, maxPrice, minimumRating, inStock, page, size, sortBy, direction);
    }

    @GetMapping("/products/{id}")
    @Operation(summary = "Get product details")
    public ProductDetailResponse findById(@PathVariable @Min(1) Long id) {
        return productService.findById(id);
    }

    @GetMapping("/categories")
    @Operation(summary = "List active categories")
    public List<CategoryResponse> categories() {
        return productService.categories();
    }

    @GetMapping("/brands")
    @Operation(summary = "List active product brands")
    public List<String> brands() {
        return productService.brands();
    }
}
