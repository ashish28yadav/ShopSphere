package com.shopsphere.cart.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.shopsphere.cart.dto.UpdateCartItemRequest;
import com.shopsphere.cart.model.Cart;
import com.shopsphere.cart.repository.CartItemRepository;
import com.shopsphere.cart.repository.CartRepository;
import com.shopsphere.catalog.model.Category;
import com.shopsphere.catalog.model.Product;
import com.shopsphere.catalog.repository.ProductRepository;
import com.shopsphere.user.model.User;
import com.shopsphere.user.repository.UserRepository;
import java.math.BigDecimal;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class CartServiceTest {
    private CartItemRepository cartItemRepository;
    private CartRepository cartRepository;
    private ProductRepository productRepository;
    private UserRepository userRepository;
    private CartService cartService;
    private Cart cart;
    private Product product;

    @BeforeEach
    void setUp() {
        cartItemRepository = mock(CartItemRepository.class);
        cartRepository = mock(CartRepository.class);
        productRepository = mock(ProductRepository.class);
        userRepository = mock(UserRepository.class);
        cartService = new CartService(cartRepository, cartItemRepository, productRepository, userRepository);

        User user = new User();
        user.setId(7L);
        when(userRepository.findByEmailIgnoreCase("customer@example.com")).thenReturn(Optional.of(user));

        cart = new Cart();
        cart.setId(11L);
        when(cartRepository.findByUserIdForUpdate(7L)).thenReturn(Optional.of(cart));
        when(cartRepository.findByUserId(7L)).thenReturn(Optional.of(cart));
        when(cartItemRepository.findByCartIdAndProductId(11L, 23L))
            .thenReturn(Optional.empty())
            .thenAnswer(invocation -> Optional.ofNullable(cart.getItems().isEmpty() ? null : cart.getItems().getFirst()));

        Category category = new Category();
        category.setName("Home");
        product = new Product();
        product.setId(23L);
        product.setSku("LAMP-23");
        product.setName("Desk Lamp");
        product.setBrand("Northstar");
        product.setCategory(category);
        product.setPrice(new BigDecimal("24.99"));
        product.setOriginalPrice(new BigDecimal("29.99"));
        product.setStockQuantity(8);
        product.setActive(true);
        when(productRepository.findById(23L)).thenReturn(Optional.of(product));
    }

    @Test
    void putUpdateCreatesMissingCartItemAndCanBeRetriedAtSameQuantity() {
        var firstResponse = cartService.update("customer@example.com", 23L, new UpdateCartItemRequest(2));
        var retryResponse = cartService.update("customer@example.com", 23L, new UpdateCartItemRequest(2));

        assertEquals(2, firstResponse.itemCount());
        assertEquals(2, retryResponse.itemCount());
        assertEquals(1, cart.getItems().size());
        assertEquals(2, cart.getItems().getFirst().getQuantity());
        verify(cartItemRepository, org.mockito.Mockito.times(2)).save(cart.getItems().getFirst());
    }
}
