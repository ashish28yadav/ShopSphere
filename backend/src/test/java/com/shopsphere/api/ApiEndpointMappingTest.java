package com.shopsphere.api;

import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;

import com.shopsphere.address.controller.AddressController;
import com.shopsphere.address.service.AddressService;
import com.shopsphere.admin.controller.AdminCustomerController;
import com.shopsphere.admin.controller.AdminDashboardController;
import com.shopsphere.admin.controller.AdminOrderController;
import com.shopsphere.admin.service.AdminCustomerService;
import com.shopsphere.admin.service.AdminDashboardService;
import com.shopsphere.admin.service.AdminOrderService;
import com.shopsphere.auth.controller.AuthController;
import com.shopsphere.auth.service.AuthService;
import com.shopsphere.cart.controller.CartController;
import com.shopsphere.cart.service.CartService;
import com.shopsphere.catalog.controller.AdminCatalogController;
import com.shopsphere.catalog.controller.AdminInventoryController;
import com.shopsphere.catalog.controller.ProductController;
import com.shopsphere.catalog.service.AdminCatalogService;
import com.shopsphere.catalog.service.InventoryService;
import com.shopsphere.catalog.service.ProductImageStorageService;
import com.shopsphere.catalog.service.ProductService;
import com.shopsphere.order.controller.OrderController;
import com.shopsphere.order.controller.PaymentController;
import com.shopsphere.order.service.OrderService;
import com.shopsphere.order.service.PaymentService;
import com.shopsphere.review.controller.ReviewController;
import com.shopsphere.review.service.ReviewService;
import com.shopsphere.user.controller.UserController;
import com.shopsphere.user.service.UserService;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.mock.web.MockMultipartFile;

class ApiEndpointMappingTest {
    private final AuthService authService = mock(AuthService.class);
    private final UserService userService = mock(UserService.class);
    private final ProductService productService = mock(ProductService.class);
    private final CartService cartService = mock(CartService.class);
    private final AddressService addressService = mock(AddressService.class);
    private final OrderService orderService = mock(OrderService.class);
    private final PaymentService paymentService = mock(PaymentService.class);
    private final ReviewService reviewService = mock(ReviewService.class);
    private final AdminCatalogService adminCatalogService = mock(AdminCatalogService.class);
    private final ProductImageStorageService imageStorage = mock(ProductImageStorageService.class);
    private final InventoryService inventoryService = mock(InventoryService.class);
    private final AdminOrderService adminOrderService = mock(AdminOrderService.class);
    private final AdminCustomerService adminCustomerService = mock(AdminCustomerService.class);
    private final AdminDashboardService adminDashboardService = mock(AdminDashboardService.class);

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.standaloneSetup(
            new AuthController(authService),
            new UserController(userService),
            new ProductController(productService),
            new CartController(cartService),
            new AddressController(addressService),
            new OrderController(orderService, paymentService),
            new PaymentController(paymentService),
            new ReviewController(reviewService),
            new AdminCatalogController(adminCatalogService, imageStorage),
            new AdminInventoryController(inventoryService),
            new AdminOrderController(adminOrderService),
            new AdminCustomerController(adminCustomerService),
            new AdminDashboardController(adminDashboardService)
        ).build();
    }

    @Test
    void everyControllerEndpointResolvesToAHandler() throws Exception {
        List<Route> routes = List.of(
            new Route(HttpMethod.POST, "/api/v1/auth/register", "{}"),
            new Route(HttpMethod.POST, "/api/v1/auth/login", "{}"),
            new Route(HttpMethod.GET, "/api/v1/users/me", null),
            new Route(HttpMethod.GET, "/api/v1/products", null),
            new Route(HttpMethod.GET, "/api/v1/products/1", null),
            new Route(HttpMethod.GET, "/api/v1/categories", null),
            new Route(HttpMethod.GET, "/api/v1/brands", null),
            new Route(HttpMethod.GET, "/api/v1/cart", null),
            new Route(HttpMethod.POST, "/api/v1/cart/items", "{}"),
            new Route(HttpMethod.PUT, "/api/v1/cart/items/1", "{}"),
            new Route(HttpMethod.DELETE, "/api/v1/cart/items/1", null),
            new Route(HttpMethod.DELETE, "/api/v1/cart", null),
            new Route(HttpMethod.GET, "/api/v1/addresses", null),
            new Route(HttpMethod.POST, "/api/v1/addresses", "{}"),
            new Route(HttpMethod.PUT, "/api/v1/addresses/1", "{}"),
            new Route(HttpMethod.DELETE, "/api/v1/addresses/1", null),
            new Route(HttpMethod.POST, "/api/v1/orders", "{}"),
            new Route(HttpMethod.GET, "/api/v1/orders", null),
            new Route(HttpMethod.GET, "/api/v1/orders/1", null),
            new Route(HttpMethod.POST, "/api/v1/orders/1/cancel", null),
            new Route(HttpMethod.GET, "/api/v1/payments/orders/1", null),
            new Route(HttpMethod.POST, "/api/v1/payments/orders/1/intent", null),
            new Route(HttpMethod.POST, "/api/v1/payments/webhooks/stripe", "{\"id\":\"evt_test\"}"),
            new Route(HttpMethod.GET, "/api/v1/products/1/reviews", null),
            new Route(HttpMethod.POST, "/api/v1/products/1/reviews", "{}"),
            new Route(HttpMethod.GET, "/api/v1/admin/dashboard", null),
            new Route(HttpMethod.GET, "/api/v1/admin/customers", null),
            new Route(HttpMethod.GET, "/api/v1/admin/products", null),
            new Route(HttpMethod.GET, "/api/v1/admin/products/1", null),
            new Route(HttpMethod.POST, "/api/v1/admin/products", "{}"),
            new Route(HttpMethod.PUT, "/api/v1/admin/products/1", "{}"),
            new Route(HttpMethod.DELETE, "/api/v1/admin/products/1", null),
            new Route(HttpMethod.GET, "/api/v1/admin/categories", null),
            new Route(HttpMethod.POST, "/api/v1/admin/categories", "{}"),
            new Route(HttpMethod.PUT, "/api/v1/admin/categories/1", "{}"),
            new Route(HttpMethod.DELETE, "/api/v1/admin/categories/1", null),
            new Route(HttpMethod.GET, "/api/v1/admin/inventory", null),
            new Route(HttpMethod.GET, "/api/v1/admin/inventory/low-stock", null),
            new Route(HttpMethod.PATCH, "/api/v1/admin/inventory/products/1", "{}"),
            new Route(HttpMethod.GET, "/api/v1/admin/orders", null),
            new Route(HttpMethod.PATCH, "/api/v1/admin/orders/1/status", "{}")
        );

        for (Route route : routes) {
            MockHttpServletRequestBuilder request = request(route.method(), route.path())
                .principal(() -> "route-test@example.test");
            if (route.path().equals("/api/v1/payments/webhooks/stripe")) {
                request.header("Stripe-Signature", "test-signature");
            }
            if (route.body() != null) {
                request.contentType(MediaType.APPLICATION_JSON).content(route.body());
            }
            int status = mockMvc.perform(request).andReturn().getResponse().getStatus();
            assertTrue(status != 404 && status != 405, route.method() + " " + route.path() + " was not mapped.");
        }

        int uploadStatus = mockMvc.perform(multipart("/api/v1/admin/products/images")
                .file(new MockMultipartFile("file", "product.png", "image/png", new byte[] {1}))
                .principal(() -> "route-test@example.test"))
            .andReturn()
            .getResponse()
            .getStatus();
        assertTrue(uploadStatus != 404 && uploadStatus != 405, "POST /api/v1/admin/products/images was not mapped.");
    }

    private record Route(HttpMethod method, String path, String body) {
    }
}
