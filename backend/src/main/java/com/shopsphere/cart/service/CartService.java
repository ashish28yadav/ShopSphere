package com.shopsphere.cart.service;

import com.shopsphere.cart.dto.AddCartItemRequest;
import com.shopsphere.cart.dto.CartResponse;
import com.shopsphere.cart.dto.UpdateCartItemRequest;
import com.shopsphere.cart.model.Cart;
import com.shopsphere.cart.model.CartItem;
import com.shopsphere.cart.repository.CartItemRepository;
import com.shopsphere.cart.repository.CartRepository;
import com.shopsphere.catalog.model.Product;
import com.shopsphere.catalog.repository.ProductRepository;
import com.shopsphere.common.exception.BadRequestException;
import com.shopsphere.common.exception.ResourceNotFoundException;
import com.shopsphere.common.pricing.PricingPolicy;
import com.shopsphere.user.repository.UserRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Comparator;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CartService {
    private final CartRepository cartRepository;
    private final CartItemRepository cartItemRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;

    public CartService(
        CartRepository cartRepository,
        CartItemRepository cartItemRepository,
        ProductRepository productRepository,
        UserRepository userRepository
    ) {
        this.cartRepository = cartRepository;
        this.cartItemRepository = cartItemRepository;
        this.productRepository = productRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public CartResponse get(String email) {
        Cart cart = requireCart(email);
        return toResponse(cart);
    }

    @Transactional
    public CartResponse add(String email, AddCartItemRequest request) {
        Cart cart = requireCart(email);
        Product product = productRepository.findById(request.productId())
            .filter(Product::isActive)
            .orElseThrow(() -> new ResourceNotFoundException("Product not found."));
        CartItem item = cartItemRepository.findByCartIdAndProductId(cart.getId(), product.getId()).orElse(null);
        int currentQuantity = item == null ? 0 : item.getQuantity();
        if (request.quantity() > product.getStockQuantity() - currentQuantity) {
            throw new BadRequestException("Requested quantity exceeds available stock for " + product.getName() + ".");
        }
        int newQuantity = currentQuantity + request.quantity();
        if (item == null) {
            item = new CartItem();
            item.setCart(cart);
            item.setProduct(product);
            cart.getItems().add(item);
        }
        item.setQuantity(newQuantity);
        cartItemRepository.save(item);
        return toResponse(cart);
    }

    @Transactional
    public CartResponse update(String email, Long productId, UpdateCartItemRequest request) {
        Cart cart = requireCart(email);
        CartItem item = cartItemRepository.findByCartIdAndProductId(cart.getId(), productId).orElse(null);
        if (item == null) {
            Product product = productRepository.findById(productId)
                .filter(Product::isActive)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found."));
            requireAvailable(product, request.quantity());
            item = new CartItem();
            item.setCart(cart);
            item.setProduct(product);
            cart.getItems().add(item);
        } else {
            requireAvailable(item.getProduct(), request.quantity());
        }
        item.setQuantity(request.quantity());
        cartItemRepository.save(item);
        return toResponse(cart);
    }

    @Transactional
    public CartResponse remove(String email, Long productId) {
        Cart cart = requireCart(email);
        CartItem item = cartItemRepository.findByCartIdAndProductId(cart.getId(), productId)
            .orElseThrow(() -> new ResourceNotFoundException("Cart item not found."));
        cart.getItems().remove(item);
        return toResponse(cart);
    }

    @Transactional
    public void clear(String email) {
        Cart cart = requireCart(email);
        cart.getItems().clear();
    }

    private Cart requireCart(String email) {
        Long userId = userRepository.findByEmailIgnoreCase(email)
            .orElseThrow(() -> new ResourceNotFoundException("User not found."))
            .getId();
        cartRepository.findByUserIdForUpdate(userId);
        return cartRepository.findByUserId(userId).orElseGet(() -> {
            Cart cart = new Cart();
            cart.setUser(userRepository.getReferenceById(userId));
            return cartRepository.save(cart);
        });
    }

    private void requireAvailable(Product product, int quantity) {
        if (!product.isActive()) throw new ResourceNotFoundException("Product not found.");
        if (quantity > product.getStockQuantity()) {
            throw new BadRequestException("Requested quantity exceeds available stock for " + product.getName() + ".");
        }
    }

    private CartResponse toResponse(Cart cart) {
        var lines = cart.getItems().stream()
            .filter(item -> item.getProduct().isActive())
            .sorted(Comparator.comparing(item -> item.getProduct().getName()))
            .map(item -> {
                Product product = item.getProduct();
                BigDecimal lineTotal = PricingPolicy.lineTotal(product, item.getQuantity());
                BigDecimal savings = PricingPolicy.productSavings(product, item.getQuantity());
                String image = product.getImages().stream()
                    .min(Comparator.comparing(com.shopsphere.catalog.model.ProductImage::getDisplayOrder))
                    .map(com.shopsphere.catalog.model.ProductImage::getUrl)
                    .orElse(null);
                return new CartResponse.CartLineResponse(
                    product.getId(), product.getSku(), product.getName(), product.getBrand(), product.getCategory().getName(), image,
                    item.getQuantity(), product.getStockQuantity(), product.getPrice(), product.getOriginalPrice(),
                    lineTotal, savings
                );
            }).toList();
        int itemCount = lines.stream().mapToInt(CartResponse.CartLineResponse::quantity).sum();
        BigDecimal originalSubtotal = lines.stream()
            .map(line -> line.originalUnitPrice().multiply(BigDecimal.valueOf(line.quantity())))
            .reduce(BigDecimal.ZERO, BigDecimal::add).setScale(2, RoundingMode.HALF_UP);
        BigDecimal subtotal = lines.stream().map(CartResponse.CartLineResponse::lineTotal)
            .reduce(BigDecimal.ZERO, BigDecimal::add).setScale(2, RoundingMode.HALF_UP);
        BigDecimal savings = originalSubtotal.subtract(subtotal).max(BigDecimal.ZERO).setScale(2, RoundingMode.HALF_UP);
        BigDecimal delivery = PricingPolicy.delivery(subtotal, itemCount);
        BigDecimal estimatedTotal = PricingPolicy.estimatedTotal(subtotal, delivery, BigDecimal.ZERO);
        BigDecimal amountUntilFree = PricingPolicy.FREE_DELIVERY_THRESHOLD.subtract(subtotal).max(BigDecimal.ZERO).setScale(2, java.math.RoundingMode.HALF_UP);
        return new CartResponse(cart.getId(), lines, itemCount, originalSubtotal, savings, subtotal, delivery, estimatedTotal, amountUntilFree);
    }
}
