package com.shopsphere.order.service;

import com.shopsphere.address.model.Address;
import com.shopsphere.address.repository.AddressRepository;
import com.shopsphere.cart.model.Cart;
import com.shopsphere.cart.model.CartItem;
import com.shopsphere.cart.repository.CartRepository;
import com.shopsphere.catalog.model.Product;
import com.shopsphere.catalog.repository.ProductRepository;
import com.shopsphere.catalog.service.InventoryMovementService;
import com.shopsphere.common.dto.PageResponse;
import com.shopsphere.common.exception.BadRequestException;
import com.shopsphere.common.exception.ResourceNotFoundException;
import com.shopsphere.common.model.OrderStatus;
import com.shopsphere.common.model.PaymentMethod;
import com.shopsphere.common.model.PaymentStatus;
import com.shopsphere.common.pricing.PricingPolicy;
import com.shopsphere.order.dto.CreateOrderRequest;
import com.shopsphere.order.dto.OrderResponse;
import com.shopsphere.order.model.Order;
import com.shopsphere.order.model.OrderItem;
import com.shopsphere.order.model.Payment;
import com.shopsphere.order.repository.OrderRepository;
import com.shopsphere.user.model.User;
import com.shopsphere.user.repository.UserRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.stream.Collectors;
import java.util.UUID;
import java.time.Instant;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class OrderService {
    private final OrderRepository orderRepository;
    private final CartRepository cartRepository;
    private final AddressRepository addressRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;
    private final InventoryMovementService inventoryMovementService;
    private final long reservationMinutes;

    public OrderService(
        OrderRepository orderRepository,
        CartRepository cartRepository,
        AddressRepository addressRepository,
        ProductRepository productRepository,
        UserRepository userRepository,
        InventoryMovementService inventoryMovementService,
        @org.springframework.beans.factory.annotation.Value("${app.inventory.reservation-minutes:30}") long reservationMinutes
    ) {
        if (reservationMinutes <= 0) throw new IllegalArgumentException("Inventory reservation duration must be positive.");
        this.orderRepository = orderRepository;
        this.cartRepository = cartRepository;
        this.addressRepository = addressRepository;
        this.productRepository = productRepository;
        this.userRepository = userRepository;
        this.inventoryMovementService = inventoryMovementService;
        this.reservationMinutes = reservationMinutes;
    }

    @Transactional
    public OrderResponse create(String email, CreateOrderRequest request) {
        User user = requireUser(email);
        Address address = addressRepository.findByIdAndUserId(request.addressId(), user.getId())
            .orElseThrow(() -> new ResourceNotFoundException("Delivery address not found."));
        cartRepository.findByUserIdForUpdate(user.getId());
        Cart cart = cartRepository.findByUserId(user.getId())
            .orElseThrow(() -> new BadRequestException("Your cart is empty."));
        if (cart.getItems().isEmpty()) throw new BadRequestException("Your cart is empty.");

        Order order = new Order();
        order.setOrderNumber("SS-" + UUID.randomUUID().toString().replace("-", "").substring(0, 16).toUpperCase());
        order.setUser(user);
        order.setDeliveryAddress(address);
        order.setAddressSnapshot(addressSnapshot(address));
        order.setDeliveryRecipientName(address.getRecipientName());
        order.setDeliveryAddressLine1(address.getAddressLine1());
        order.setDeliveryAddressLine2(address.getAddressLine2());
        order.setDeliveryCity(address.getCity());
        order.setDeliveryRegion(address.getRegion());
        order.setDeliveryPostalCode(address.getPostalCode());
        order.setDeliveryCountry(address.getCountry());
        order.setDeliveryPhone(address.getPhone());
        boolean paymentRequired = request.paymentMethod() != PaymentMethod.CASH_ON_DELIVERY;
        order.setStatus(paymentRequired ? OrderStatus.PENDING : OrderStatus.CONFIRMED);
        order.setInventoryReservationActive(paymentRequired);
        order.setReservationExpiresAt(paymentRequired ? Instant.now().plusSeconds(reservationMinutes * 60) : null);
        order.setItems(new ArrayList<>());

        BigDecimal subtotal = BigDecimal.ZERO;
        BigDecimal discount = BigDecimal.ZERO;
        for (CartItem cartItem : cart.getItems().stream().sorted(Comparator.comparing(item -> item.getProduct().getId())).toList()) {
            Product product = productRepository.findActiveByIdForUpdate(cartItem.getProduct().getId())
                .orElseThrow(() -> new BadRequestException("A product in your cart is no longer available."));
            if (cartItem.getQuantity() > product.getStockQuantity()) {
                throw new BadRequestException("There is not enough stock for " + product.getName() + ".");
            }
            BigDecimal lineTotal = PricingPolicy.lineTotal(product, cartItem.getQuantity());
            BigDecimal lineDiscount = PricingPolicy.productSavings(product, cartItem.getQuantity());
            subtotal = subtotal.add(lineTotal);
            discount = discount.add(lineDiscount);

            OrderItem orderItem = new OrderItem();
            orderItem.setOrder(order);
            orderItem.setProduct(product);
            orderItem.setProductName(product.getName());
            orderItem.setProductSku(product.getSku());
            orderItem.setUnitPrice(product.getPrice());
            orderItem.setOriginalUnitPrice(product.getOriginalPrice());
            orderItem.setQuantity(cartItem.getQuantity());
            orderItem.setLineTotal(lineTotal);
            order.getItems().add(orderItem);

            product.setStockQuantity(product.getStockQuantity() - cartItem.getQuantity());
        }

        subtotal = subtotal.setScale(2, RoundingMode.HALF_UP);
        discount = discount.setScale(2, RoundingMode.HALF_UP);
        BigDecimal delivery = PricingPolicy.delivery(subtotal, cart.getItems().stream().mapToInt(CartItem::getQuantity).sum());
        BigDecimal total = PricingPolicy.estimatedTotal(subtotal, delivery, PricingPolicy.NO_TAX_RULE_CONFIGURED);
        order.setSubtotalAmount(subtotal);
        order.setDiscountAmount(discount);
        order.setDeliveryAmount(delivery);
        order.setTaxAmount(PricingPolicy.NO_TAX_RULE_CONFIGURED);
        order.setTotalAmount(total);

        Payment payment = new Payment();
        payment.setOrder(order);
        payment.setMethod(request.paymentMethod());
        payment.setStatus(PaymentStatus.PENDING);
        payment.setAmount(total);
        order.setPayment(payment);

        Order saved = orderRepository.saveAndFlush(order);
        for (OrderItem item : saved.getItems()) {
            inventoryMovementService.record(
                item.getProduct().getId(), saved.getId(), user.getId(),
                paymentRequired ? "ORDER_RESERVED" : "ORDER_COMMITTED",
                -item.getQuantity(), item.getProduct().getStockQuantity(),
                "Inventory reserved for order " + saved.getOrderNumber()
            );
        }
        cart.getItems().clear();
        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public PageResponse<OrderResponse> list(String email, int page, int size) {
        Long userId = requireUser(email).getId();
        Page<Order> result = orderRepository.findAllByUserId(
            userId,
            PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"))
        );
        return PageResponse.from(result.map(this::toResponse));
    }

    @Transactional(readOnly = true)
    public OrderResponse get(String email, Long orderId) {
        Long userId = requireUser(email).getId();
        Order order = orderRepository.findByIdAndUser_Id(orderId, userId)
            .orElseThrow(() -> new ResourceNotFoundException("Order not found."));
        return toResponse(order);
    }

    private User requireUser(String email) {
        return userRepository.findByEmailIgnoreCase(email)
            .orElseThrow(() -> new ResourceNotFoundException("User not found."));
    }

    private String addressSnapshot(Address address) {
        return java.util.stream.Stream.of(
                address.getRecipientName(),
                address.getAddressLine1(),
                address.getAddressLine2(),
                address.getCity(),
                address.getRegion(),
                address.getPostalCode(),
                address.getCountry()
            )
            .filter(value -> value != null && !value.isBlank())
            .collect(Collectors.joining(", "));
    }

    private OrderResponse toResponse(Order order) {
        var addressResponse = new OrderResponse.AddressSummary(
            order.getDeliveryRecipientName(), order.getDeliveryAddressLine1(), order.getDeliveryAddressLine2(),
            order.getDeliveryCity(), order.getDeliveryRegion(), order.getDeliveryPostalCode(),
            order.getDeliveryCountry(), order.getDeliveryPhone()
        );
        var items = order.getItems().stream()
            .map(item -> new OrderResponse.ItemSummary(
                item.getProduct().getId(), item.getProductName(), item.getProductSku(),
                item.getUnitPrice(), item.getOriginalUnitPrice(), item.getQuantity(), item.getLineTotal()
            )).toList();
        var payment = order.getPayment() == null ? null : new OrderResponse.PaymentSummary(
            order.getPayment().getMethod(), order.getPayment().getStatus(), order.getPayment().getAmount()
        );
        return new OrderResponse(
            order.getId(), order.getOrderNumber(), order.getStatus(), order.getSubtotalAmount(),
            order.getDiscountAmount(), order.getDeliveryAmount(), order.getTaxAmount(),
            order.getTotalAmount(), order.getCreatedAt(), addressResponse, items, payment
        );
    }
}
