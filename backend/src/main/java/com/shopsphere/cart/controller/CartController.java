package com.shopsphere.cart.controller;

import com.shopsphere.cart.dto.AddCartItemRequest;
import com.shopsphere.cart.dto.CartResponse;
import com.shopsphere.cart.dto.UpdateCartItemRequest;
import com.shopsphere.cart.service.CartService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import java.security.Principal;
import org.springframework.http.HttpStatus;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@Validated
@RestController
@RequestMapping("/api/v1/cart")
public class CartController {
    private final CartService cartService;

    public CartController(CartService cartService) {
        this.cartService = cartService;
    }

    @GetMapping
    public CartResponse get(Principal principal) {
        return cartService.get(principal.getName());
    }

    @PostMapping("/items")
    @ResponseStatus(HttpStatus.CREATED)
    public CartResponse add(Principal principal, @Valid @RequestBody AddCartItemRequest request) {
        return cartService.add(principal.getName(), request);
    }

    @PutMapping("/items/{productId}")
    public CartResponse update(
        Principal principal,
        @PathVariable @Positive Long productId,
        @Valid @RequestBody UpdateCartItemRequest request
    ) {
        return cartService.update(principal.getName(), productId, request);
    }

    @DeleteMapping("/items/{productId}")
    public CartResponse remove(Principal principal, @PathVariable @Positive Long productId) {
        return cartService.remove(principal.getName(), productId);
    }

    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void clear(Principal principal) {
        cartService.clear(principal.getName());
    }
}
