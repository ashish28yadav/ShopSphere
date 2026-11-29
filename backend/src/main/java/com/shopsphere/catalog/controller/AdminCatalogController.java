package com.shopsphere.catalog.controller;

import com.shopsphere.catalog.dto.AdminCategoryResponse;
import com.shopsphere.catalog.dto.AdminProductResponse;
import com.shopsphere.catalog.dto.CategoryUpsertRequest;
import com.shopsphere.catalog.dto.ImageUploadResponse;
import com.shopsphere.catalog.dto.ProductUpsertRequest;
import com.shopsphere.catalog.service.AdminCatalogService;
import com.shopsphere.catalog.service.ProductImageStorageService;
import com.shopsphere.common.dto.PageResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import java.security.Principal;

@Validated
@RestController
@RequestMapping("/api/v1/admin")
@PreAuthorize("hasRole('ADMIN')")
@Tag(name = "Admin catalog", description = "Manage products, categories, and product images")
@SecurityRequirement(name = "bearerAuth")
public class AdminCatalogController {
    private final AdminCatalogService catalogService;
    private final ProductImageStorageService imageStorage;

    public AdminCatalogController(AdminCatalogService catalogService, ProductImageStorageService imageStorage) {
        this.catalogService = catalogService;
        this.imageStorage = imageStorage;
    }

    @GetMapping("/products")
    @Operation(summary = "Search products in the admin catalog")
    public PageResponse<AdminProductResponse> listProducts(
        @RequestParam(required = false) @Size(max = 100) String search,
        @RequestParam(defaultValue = "0") @Min(0) int page,
        @RequestParam(defaultValue = "25") @Min(1) @Max(100) int size
    ) {
        return catalogService.listProducts(search, page, size);
    }

    @GetMapping("/products/{productId}")
    @Operation(summary = "Get a product in the admin catalog")
    public AdminProductResponse getProduct(@PathVariable @Min(1) Long productId) {
        return catalogService.getProduct(productId);
    }

    @PostMapping("/products")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Create a product")
    public AdminProductResponse createProduct(Principal principal, @Valid @RequestBody ProductUpsertRequest request) {
        return catalogService.saveProduct(principal.getName(), null, request);
    }

    @PutMapping("/products/{productId}")
    @Operation(summary = "Update a product")
    public AdminProductResponse updateProduct(
        Principal principal,
        @PathVariable @Min(1) Long productId,
        @Valid @RequestBody ProductUpsertRequest request
    ) {
        return catalogService.saveProduct(principal.getName(), productId, request);
    }

    @DeleteMapping("/products/{productId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Archive a product")
    public void archiveProduct(@PathVariable @Min(1) Long productId) {
        catalogService.archiveProduct(productId);
    }

    @PostMapping(path = "/products/images", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Upload a product image")
    public ImageUploadResponse uploadImage(@RequestParam("file") MultipartFile file) {
        return new ImageUploadResponse(imageStorage.store(file));
    }

    @GetMapping("/categories")
    @Operation(summary = "List admin categories")
    public List<AdminCategoryResponse> listCategories() {
        return catalogService.listCategories();
    }

    @PostMapping("/categories")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Create a category")
    public AdminCategoryResponse createCategory(@Valid @RequestBody CategoryUpsertRequest request) {
        return catalogService.createCategory(request);
    }

    @PutMapping("/categories/{categoryId}")
    @Operation(summary = "Update a category")
    public AdminCategoryResponse updateCategory(
        @PathVariable @Min(1) Long categoryId,
        @Valid @RequestBody CategoryUpsertRequest request
    ) {
        return catalogService.updateCategory(categoryId, request);
    }

    @DeleteMapping("/categories/{categoryId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Archive a category")
    public void archiveCategory(@PathVariable @Min(1) Long categoryId) {
        catalogService.archiveCategory(categoryId);
    }
}
