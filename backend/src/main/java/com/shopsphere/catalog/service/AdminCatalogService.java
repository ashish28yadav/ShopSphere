package com.shopsphere.catalog.service;

import com.shopsphere.catalog.dto.AdminCategoryResponse;
import com.shopsphere.catalog.dto.AdminProductResponse;
import com.shopsphere.catalog.dto.CategoryUpsertRequest;
import com.shopsphere.catalog.dto.ProductUpsertRequest;
import com.shopsphere.catalog.model.Category;
import com.shopsphere.catalog.model.Product;
import com.shopsphere.catalog.model.ProductImage;
import com.shopsphere.catalog.repository.CategoryRepository;
import com.shopsphere.catalog.repository.ProductRepository;
import com.shopsphere.common.dto.PageResponse;
import com.shopsphere.common.exception.BadRequestException;
import com.shopsphere.common.exception.ConflictException;
import com.shopsphere.common.exception.ResourceNotFoundException;
import com.shopsphere.user.model.User;
import com.shopsphere.user.repository.UserRepository;
import java.math.BigDecimal;
import java.net.URI;
import java.util.List;
import java.util.Locale;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminCatalogService {
    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final UserRepository userRepository;
    private final InventoryMovementService movementService;

    public AdminCatalogService(
        ProductRepository productRepository,
        CategoryRepository categoryRepository,
        UserRepository userRepository,
        InventoryMovementService movementService
    ) {
        this.productRepository = productRepository;
        this.categoryRepository = categoryRepository;
        this.userRepository = userRepository;
        this.movementService = movementService;
    }

    @Transactional(readOnly = true)
    public PageResponse<AdminProductResponse> listProducts(String search, int page, int size) {
        String term = search == null || search.isBlank() ? null : "%" + search.trim() + "%";
        return PageResponse.from(productRepository.findAdminProducts(
            term, PageRequest.of(page, size, Sort.by(Sort.Direction.ASC, "name"))
        ).map(this::toProductResponse));
    }

    @Transactional(readOnly = true)
    public AdminProductResponse getProduct(Long productId) {
        return productRepository.findAdminDetailsById(productId)
            .map(this::toProductResponse)
            .orElseThrow(() -> new ResourceNotFoundException("Product not found."));
    }

    @Transactional
    public AdminProductResponse saveProduct(String email, Long productId, ProductUpsertRequest request) {
        String sku = request.sku().trim();
        boolean skuTaken = productId == null
            ? productRepository.existsBySkuIgnoreCase(sku)
            : productRepository.existsBySkuIgnoreCaseAndIdNot(sku, productId);
        if (skuTaken) throw new ConflictException("A product with this SKU already exists.");
        if (request.originalPrice().compareTo(request.price()) < 0) {
            throw new BadRequestException("Original price cannot be lower than the selling price.");
        }

        Category category = categoryRepository.findById(request.categoryId())
            .filter(Category::isActive)
            .orElseThrow(() -> new ResourceNotFoundException("Active category not found."));
        Product product = productId == null
            ? new Product()
            : productRepository.findAdminDetailsById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found."));
        int previousStock = productId == null ? 0 : product.getStockQuantity();

        product.setSku(sku);
        product.setName(request.name().trim());
        product.setDescription(request.description().trim());
        product.setBrand(request.brand().trim());
        product.setCategory(category);
        product.setPrice(request.price().setScale(2, java.math.RoundingMode.HALF_UP));
        product.setOriginalPrice(request.originalPrice().setScale(2, java.math.RoundingMode.HALF_UP));
        product.setStockQuantity(request.stockQuantity());
        if (request.active() != null) product.setActive(request.active());
        if (productId == null) {
            product.setRating(BigDecimal.ZERO);
            product.setReviewCount(0);
        }
        if (request.imageUrls() != null) replaceImages(product, request.imageUrls());
        Product saved = productRepository.saveAndFlush(product);

        int stockDelta = request.stockQuantity() - previousStock;
        if (stockDelta != 0) {
            User actor = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
            movementService.record(
                saved.getId(), null, actor.getId(),
                productId == null ? "ADMIN_STOCK_INITIALIZED" : "ADMIN_ADJUSTMENT",
                stockDelta, saved.getStockQuantity(),
                productId == null ? "Initial stock set during product creation" : "Stock adjusted during product update"
            );
        }
        return toProductResponse(saved);
    }

    @Transactional
    public void archiveProduct(Long productId) {
        Product product = productRepository.findById(productId)
            .orElseThrow(() -> new ResourceNotFoundException("Product not found."));
        product.setActive(false);
    }

    @Transactional(readOnly = true)
    public List<AdminCategoryResponse> listCategories() {
        return categoryRepository.findAllByOrderByNameAsc().stream().map(this::toCategoryResponse).toList();
    }

    @Transactional
    public AdminCategoryResponse createCategory(CategoryUpsertRequest request) {
        return saveCategory(null, request);
    }

    @Transactional
    public AdminCategoryResponse updateCategory(Long categoryId, CategoryUpsertRequest request) {
        return saveCategory(categoryId, request);
    }

    @Transactional
    public void archiveCategory(Long categoryId) {
        Category category = categoryRepository.findById(categoryId)
            .orElseThrow(() -> new ResourceNotFoundException("Category not found."));
        if (!category.isActive()) return;
        if (productRepository.countByCategory_IdAndActiveTrue(categoryId) > 0) {
            throw new ConflictException("Archive or move active products before archiving this category.");
        }
        if (categoryRepository.existsByParent_IdAndActiveTrue(categoryId)) {
            throw new ConflictException("Move or archive child categories before archiving this category.");
        }
        category.setActive(false);
    }

    private AdminCategoryResponse saveCategory(Long categoryId, CategoryUpsertRequest request) {
        String name = request.name().trim();
        String slug = slugify(request.slug() == null || request.slug().isBlank() ? name : request.slug());
        if (slug.isBlank()) throw new BadRequestException("Provide a category name that can be used to create a URL slug.");
        boolean nameTaken = categoryId == null
            ? categoryRepository.existsByNameIgnoreCase(name)
            : categoryRepository.existsByNameIgnoreCaseAndIdNot(name, categoryId);
        boolean slugTaken = categoryId == null
            ? categoryRepository.existsBySlugIgnoreCase(slug)
            : categoryRepository.existsBySlugIgnoreCaseAndIdNot(slug, categoryId);
        if (nameTaken || slugTaken) throw new ConflictException("A category with this name or slug already exists.");

        Category category = categoryId == null
            ? new Category()
            : categoryRepository.findById(categoryId)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found."));
        Category parent = resolveParent(request.parentId(), categoryId);
        category.setName(name);
        category.setSlug(slug);
        category.setDescription(request.description() == null || request.description().isBlank() ? null : request.description().trim());
        category.setParent(parent);
        if (categoryId == null) category.setActive(true);
        return toCategoryResponse(categoryRepository.saveAndFlush(category));
    }

    private Category resolveParent(Long parentId, Long categoryId) {
        if (parentId == null) return null;
        Long currentId = parentId;
        Category selectedParent = null;
        while (currentId != null) {
            if (currentId.equals(categoryId)) throw new BadRequestException("A category cannot be its own ancestor.");
            Category current = categoryRepository.findById(currentId)
                .filter(Category::isActive)
                .orElseThrow(() -> new ResourceNotFoundException("Active parent category not found."));
            if (selectedParent == null) selectedParent = current;
            currentId = current.getParent() == null ? null : current.getParent().getId();
        }
        return selectedParent;
    }

    private void replaceImages(Product product, List<String> imageUrls) {
        List<String> urls = imageUrls.stream().map(String::trim).distinct().toList();
        if (urls.size() > 8) throw new BadRequestException("A product can have up to eight images.");
        for (String url : urls) validateImageUrl(url);
        product.getImages().clear();
        for (int index = 0; index < urls.size(); index++) {
            ProductImage image = new ProductImage();
            image.setProduct(product);
            image.setUrl(urls.get(index));
            image.setAltText(product.getName());
            image.setDisplayOrder(index);
            product.getImages().add(image);
        }
    }

    private void validateImageUrl(String value) {
        if (value.matches("/media/products/[a-f0-9-]{36}\\.(jpg|png)")) return;
        try {
            URI uri = URI.create(value);
            String scheme = uri.getScheme();
            if (uri.getHost() == null || uri.getUserInfo() != null ||
                !("https".equalsIgnoreCase(scheme) || "http".equalsIgnoreCase(scheme))) {
                throw new BadRequestException("Product images must use an HTTP or HTTPS URL.");
            }
        } catch (IllegalArgumentException exception) {
            throw new BadRequestException("A product image URL is invalid.");
        }
    }

    private AdminProductResponse toProductResponse(Product product) {
        List<AdminProductResponse.Image> images = product.getImages().stream()
            .sorted(java.util.Comparator.comparing(ProductImage::getDisplayOrder))
            .map(image -> new AdminProductResponse.Image(
                image.getId(), image.getUrl(), image.getAltText(), image.getDisplayOrder()
            )).toList();
        return new AdminProductResponse(
            product.getId(), product.getSku(), product.getName(), product.getDescription(),
            product.getBrand(), product.getCategory().getId(), product.getCategory().getName(),
            product.getPrice(), product.getOriginalPrice(), product.getRating(), product.getReviewCount(),
            product.getStockQuantity(), product.isActive(), images, product.getUpdatedAt()
        );
    }

    private AdminCategoryResponse toCategoryResponse(Category category) {
        return new AdminCategoryResponse(
            category.getId(), category.getName(), category.getSlug(), category.getDescription(),
            category.getParent() == null ? null : category.getParent().getId(),
            category.isActive(), category.getUpdatedAt()
        );
    }

    private String slugify(String value) {
        return value.trim().toLowerCase(Locale.ROOT)
            .replaceAll("[^a-z0-9]+", "-")
            .replaceAll("(^-+|-+$)", "");
    }
}
