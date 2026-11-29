package com.shopsphere.catalog.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.shopsphere.catalog.dto.StockUpdateRequest;
import com.shopsphere.catalog.model.Category;
import com.shopsphere.catalog.model.Product;
import com.shopsphere.catalog.repository.ProductRepository;
import com.shopsphere.user.model.User;
import com.shopsphere.user.repository.UserRepository;
import java.math.BigDecimal;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class InventoryServiceTest {
    private ProductRepository productRepository;
    private UserRepository userRepository;
    private InventoryMovementService movementService;
    private InventoryService inventoryService;
    private Product product;

    @BeforeEach
    void setUp() {
        productRepository = mock(ProductRepository.class);
        userRepository = mock(UserRepository.class);
        movementService = mock(InventoryMovementService.class);
        inventoryService = new InventoryService(productRepository, userRepository, movementService, 5);

        User admin = new User();
        admin.setId(3L);
        admin.setEmail("admin@example.com");
        when(userRepository.findByEmailIgnoreCase("admin@example.com")).thenReturn(Optional.of(admin));

        Category category = new Category();
        category.setName("Home");
        product = new Product();
        product.setId(17L);
        product.setSku("SS-HOME-17");
        product.setName("Table Lamp");
        product.setBrand("Form & Found");
        product.setCategory(category);
        product.setStockQuantity(2);
        product.setActive(true);
        when(productRepository.findByIdForUpdate(17L)).thenReturn(Optional.of(product));
    }

    @Test
    void adminStockChangeUsesLockedProductAndWritesAnAuditMovement() {
        var result = inventoryService.updateStock(
            "admin@example.com",
            17L,
            new StockUpdateRequest(9, "Restock delivery")
        );

        assertEquals(9, result.stockQuantity());
        verify(productRepository).findByIdForUpdate(17L);
        verify(productRepository).flush();
        verify(movementService).record(17L, null, 3L, "ADMIN_ADJUSTMENT", 7, 9, "Restock delivery");
    }

    @Test
    void unchangedStockDoesNotCreateAnAuditMovement() {
        inventoryService.updateStock("admin@example.com", 17L, new StockUpdateRequest(2, null));

        verify(movementService, never()).record(
            eq(17L), eq(null), eq(3L), eq("ADMIN_ADJUSTMENT"), eq(0), eq(2), eq("Admin stock adjustment")
        );
    }
}
