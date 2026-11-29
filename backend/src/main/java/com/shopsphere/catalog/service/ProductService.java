package com.shopsphere.catalog.service;

import com.shopsphere.catalog.dto.CategoryResponse;
import com.shopsphere.catalog.dto.ProductDetailResponse;
import com.shopsphere.catalog.dto.ProductSummaryResponse;
import com.shopsphere.catalog.model.Product;
import com.shopsphere.catalog.repository.CategoryRepository;
import com.shopsphere.catalog.repository.ProductRepository;
import com.shopsphere.common.dto.PageResponse;
import com.shopsphere.common.exception.BadRequestException;
import com.shopsphere.common.exception.ResourceNotFoundException;
import java.math.BigDecimal;
import java.util.List;
import java.util.Set;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ProductService {
    private static final Set<String> SORT_FIELDS = Set.of("name", "price", "rating", "reviewCount", "createdAt");
    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;

    public ProductService(ProductRepository productRepository, CategoryRepository categoryRepository) {
        this.productRepository = productRepository;
        this.categoryRepository = categoryRepository;
    }

    @Transactional(readOnly = true)
    public PageResponse<ProductSummaryResponse> search(
        String query,
        Long categoryId,
        List<String> brands,
        BigDecimal minPrice,
        BigDecimal maxPrice,
        BigDecimal minimumRating,
        boolean inStock,
        int page,
        int size,
        String sortBy,
        String direction
    ) {
        if (minPrice != null && maxPrice != null && minPrice.compareTo(maxPrice) > 0) {
            throw new BadRequestException("Minimum price cannot exceed maximum price.");
        }
        if (!SORT_FIELDS.contains(sortBy)) {
            throw new BadRequestException("Unsupported sort field.");
        }
        Sort.Direction sortDirection;
        try {
            sortDirection = Sort.Direction.fromString(direction);
        } catch (IllegalArgumentException exception) {
            throw new BadRequestException("Sort direction must be asc or desc.");
        }
        PageRequest pageable = PageRequest.of(page, size, Sort.by(sortDirection, sortBy));
        List<String> normalizedBrands = brands == null ? List.of() :
            brands.stream().map(this::blankToNull).filter(java.util.Objects::nonNull).distinct().toList();
        String normalizedQuery = blankToNull(query);
        String termPattern = normalizedQuery == null ? null : "%" + normalizedQuery.toLowerCase() + "%";
        Page<Product> result = productRepository.search(
            termPattern,
            categoryId,
            !normalizedBrands.isEmpty(),
            normalizedBrands.isEmpty() ? List.of("") : normalizedBrands,
            minPrice,
            maxPrice,
            minimumRating,
            inStock,
            pageable
        );
        return PageResponse.from(result.map(this::toSummary));
    }

    @Transactional(readOnly = true)
    public ProductDetailResponse findById(Long id) {
        Product product = productRepository.findActiveDetailsById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Product not found."));
        return toDetail(product);
    }

    @Transactional(readOnly = true)
    public List<CategoryResponse> categories() {
        return categoryRepository.findAllByActiveTrueOrderByNameAsc().stream()
            .map(category -> new CategoryResponse(
                category.getId(),
                category.getName(),
                category.getSlug(),
                category.getDescription(),
                category.getParent() == null ? null : category.getParent().getId()
            ))
            .toList();
    }

    @Transactional(readOnly = true)
    public List<String> brands() {
        return productRepository.findActiveBrands();
    }

    private ProductSummaryResponse toSummary(Product product) {
        String image = product.getImages().stream()
            .min(java.util.Comparator.comparing(com.shopsphere.catalog.model.ProductImage::getDisplayOrder))
            .map(com.shopsphere.catalog.model.ProductImage::getUrl)
            .orElse(null);
        return new ProductSummaryResponse(
            product.getId(), product.getSku(), product.getName(), product.getBrand(),
            product.getCategory().getName(), product.getPrice(), product.getOriginalPrice(),
            product.getRating(), product.getReviewCount(), product.getStockQuantity(), image
        );
    }

    private ProductDetailResponse toDetail(Product product) {
        List<ProductDetailResponse.ProductImageResponse> images = product.getImages().stream()
            .sorted(java.util.Comparator.comparing(com.shopsphere.catalog.model.ProductImage::getDisplayOrder))
            .map(image -> new ProductDetailResponse.ProductImageResponse(
                image.getId(), image.getUrl(), image.getAltText(), image.getDisplayOrder()
            ))
            .toList();
        return new ProductDetailResponse(
            product.getId(), product.getSku(), product.getName(), product.getDescription(),
            product.getBrand(), product.getCategory().getId(), product.getCategory().getName(),
            product.getPrice(), product.getOriginalPrice(), product.getRating(),
            product.getReviewCount(), product.getStockQuantity(), images,
            product.getCreatedAt(), product.getUpdatedAt()
        );
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
