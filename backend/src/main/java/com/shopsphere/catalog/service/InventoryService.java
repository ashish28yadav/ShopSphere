package com.shopsphere.catalog.service;

import com.shopsphere.catalog.dto.LowStockProductResponse;
import com.shopsphere.catalog.dto.StockUpdateRequest;
import com.shopsphere.catalog.model.Product;
import com.shopsphere.catalog.repository.ProductRepository;
import com.shopsphere.common.dto.PageResponse;
import com.shopsphere.common.exception.BadRequestException;
import com.shopsphere.common.exception.ResourceNotFoundException;
import com.shopsphere.user.repository.UserRepository;
import java.util.List;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class InventoryService {
    private final ProductRepository productRepository;
    private final UserRepository userRepository;
    private final InventoryMovementService movementService;
    private final int defaultLowStockThreshold;

    public InventoryService(
        ProductRepository productRepository,
        UserRepository userRepository,
        InventoryMovementService movementService,
        @Value("${app.inventory.low-stock-threshold:5}") int defaultLowStockThreshold
    ) {
        if (defaultLowStockThreshold < 0) throw new IllegalArgumentException("Low-stock threshold cannot be negative.");
        this.productRepository = productRepository;
        this.userRepository = userRepository;
        this.movementService = movementService;
        this.defaultLowStockThreshold = defaultLowStockThreshold;
    }

    @Transactional(readOnly = true)
    public List<LowStockProductResponse> findLowStock(Integer threshold) {
        int effectiveThreshold = threshold == null ? defaultLowStockThreshold : threshold;
        return productRepository.findActiveLowStock(effectiveThreshold).stream()
            .map(product -> toResponse(product, effectiveThreshold))
            .toList();
    }

    @Transactional(readOnly = true)
    public PageResponse<LowStockProductResponse> findInventory(int page, int size) {
        return PageResponse.from(productRepository.findAllByActiveTrue(
            PageRequest.of(page, size, Sort.by(Sort.Direction.ASC, "name"))
        ).map(product -> toResponse(product, defaultLowStockThreshold)));
    }

    @Transactional
    public LowStockProductResponse updateStock(String email, Long productId, StockUpdateRequest request) {
        Long actorId = userRepository.findByEmailIgnoreCase(email)
            .orElseThrow(() -> new ResourceNotFoundException("User not found."))
            .getId();
        Product product = productRepository.findByIdForUpdate(productId)
            .orElseThrow(() -> new ResourceNotFoundException("Product not found."));
        if (!product.isActive()) throw new ResourceNotFoundException("Product not found.");
        int previousStock = product.getStockQuantity();
        product.setStockQuantity(request.stockQuantity());
        productRepository.flush();
        int delta = request.stockQuantity() - previousStock;
        if (delta != 0) {
            movementService.record(
                product.getId(), null, actorId, "ADMIN_ADJUSTMENT", delta,
                product.getStockQuantity(), normalizeNote(request.note())
            );
        }
        return toResponse(product, defaultLowStockThreshold);
    }

    private String normalizeNote(String note) {
        if (note == null || note.isBlank()) return "Admin stock adjustment";
        String trimmed = note.trim();
        if (trimmed.length() > 240) throw new BadRequestException("Inventory adjustment note is too long.");
        return trimmed;
    }

    private LowStockProductResponse toResponse(Product product, int threshold) {
        return new LowStockProductResponse(
            product.getId(), product.getSku(), product.getName(), product.getBrand(),
            product.getCategory().getName(), product.getStockQuantity(), threshold
        );
    }
}
