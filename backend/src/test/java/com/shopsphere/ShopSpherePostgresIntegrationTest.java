package com.shopsphere;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.shopsphere.catalog.model.Product;
import com.shopsphere.common.exception.BadRequestException;
import com.shopsphere.common.model.PaymentMethod;
import com.shopsphere.order.dto.CreateOrderRequest;
import com.shopsphere.order.service.OrderService;
import com.shopsphere.order.service.StripePaymentGateway;
import com.shopsphere.user.model.Role;
import com.shopsphere.user.model.User;
import com.shopsphere.user.repository.RoleRepository;
import com.shopsphere.user.repository.UserRepository;
import com.shopsphere.catalog.repository.CategoryRepository;
import com.shopsphere.catalog.repository.ProductRepository;
import com.stripe.model.Event;
import com.stripe.model.EventDataObjectDeserializer;
import com.stripe.model.PaymentIntent;
import java.math.BigDecimal;
import java.time.Duration;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

@SpringBootTest
@org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc
@Testcontainers(disabledWithoutDocker = true)
class ShopSpherePostgresIntegrationTest {
    private static final String PASSWORD = "integration-test-password";

    @Container
    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16-alpine")
        .withDatabaseName("shopsphere_test")
        .withUsername("shopsphere_test")
        .withPassword("shopsphere_test");

    @DynamicPropertySource
    static void databaseProperties(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", POSTGRES::getJdbcUrl);
        registry.add("spring.datasource.username", POSTGRES::getUsername);
        registry.add("spring.datasource.password", POSTGRES::getPassword);
        registry.add("app.jwt.secret", () -> "integration-test-secret-with-at-least-32-bytes");
        registry.add("app.jwt.expiration-ms", () -> "3600000");
        registry.add("app.stripe.secret-key", () -> "sk_test_local_only");
        registry.add("app.stripe.publishable-key", () -> "pk_test_local_only");
        registry.add("app.stripe.webhook-secret", () -> "whsec_local_only");
        registry.add("app.admin.bootstrap-email", () -> "");
        registry.add("app.admin.bootstrap-password", () -> "");
    }

    @Autowired MockMvc mockMvc;
    @Autowired ObjectMapper objectMapper;
    @Autowired UserRepository userRepository;
    @Autowired RoleRepository roleRepository;
    @Autowired PasswordEncoder passwordEncoder;
    @Autowired ProductRepository productRepository;
    @Autowired CategoryRepository categoryRepository;
    @Autowired OrderService orderService;
    @Autowired JdbcTemplate jdbcTemplate;

    @MockitoBean
    StripePaymentGateway stripe;

    @Test
    void authenticatesAndCompletesCustomerCatalogCartOrderPaymentAndReviewLifecycle() throws Exception {
        Customer customer = registerCustomer();

        mockMvc.perform(get("/api/v1/users/me"))
            .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/products/3"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.id").value(3))
            .andExpect(jsonPath("$.price").value(42.50));

        MvcResult login = mockMvc.perform(post("/api/v1/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json(Map.of("email", customer.email(), "password", PASSWORD))))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.tokenType").value("Bearer"))
            .andReturn();
        String customerToken = read(login).path("accessToken").asText();
        mockMvc.perform(get("/api/v1/users/me").header("Authorization", bearer(customerToken)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.email").value(customer.email()));

        long addressId = createAddress(customerToken);
        mockMvc.perform(get("/api/v1/addresses").header("Authorization", bearer(customerToken)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.length()").value(1));
        mockMvc.perform(post("/api/v1/cart/items")
                .header("Authorization", bearer(customerToken))
                .contentType(MediaType.APPLICATION_JSON)
                .content(json(Map.of("productId", 3, "quantity", 1))))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.items[0].quantity").value(1));

        MvcResult createdOrder = mockMvc.perform(post("/api/v1/orders")
                .header("Authorization", bearer(customerToken))
                .contentType(MediaType.APPLICATION_JSON)
                .content(json(Map.of("addressId", addressId, "paymentMethod", "CARD"))))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.subtotal").value(42.50))
            .andExpect(jsonPath("$.delivery").value(6.95))
            .andExpect(jsonPath("$.tax").value(0.0))
            .andExpect(jsonPath("$.total").value(49.45))
            .andExpect(jsonPath("$.items[0].quantity").value(1))
            .andReturn();
        long orderId = read(createdOrder).path("id").asLong();

        PaymentIntent pendingIntent = mock(PaymentIntent.class);
        when(pendingIntent.getId()).thenReturn("pi_test_local_integration");
        when(pendingIntent.getStatus()).thenReturn("requires_payment_method");
        when(pendingIntent.getClientSecret()).thenReturn("pi_test_local_integration_secret");
        when(stripe.createIntent(eq(4945L), eq(orderId), anyLong(), anyString())).thenReturn(pendingIntent);
        when(stripe.publishableKey()).thenReturn("pk_test_local_only");
        when(stripe.currency()).thenReturn("inr");
        MvcResult intentResult = mockMvc.perform(post("/api/v1/payments/orders/{id}/intent", orderId)
                .header("Authorization", bearer(customerToken)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.paymentIntentId").value("pi_test_local_integration"))
            .andExpect(jsonPath("$.amount").value(49.45))
            .andExpect(jsonPath("$.currency").value("inr"))
            .andReturn();
        assertEquals(orderId, read(intentResult).path("orderId").asLong());

        PaymentIntent successfulIntent = mock(PaymentIntent.class);
        when(successfulIntent.getId()).thenReturn("pi_test_local_integration");
        when(successfulIntent.getAmount()).thenReturn(4945L);
        when(successfulIntent.getCurrency()).thenReturn("inr");
        when(successfulIntent.getMetadata()).thenReturn(Map.of(
            "shopsphere_order_id", Long.toString(orderId),
            "shopsphere_payment_id", jdbcTemplate.queryForObject(
                "SELECT id FROM payments WHERE order_id = ?", Long.class, orderId
            ).toString()
        ));
        EventDataObjectDeserializer eventData = mock(EventDataObjectDeserializer.class);
        when(eventData.getObject()).thenReturn(java.util.Optional.of(successfulIntent));
        Event successEvent = mock(Event.class);
        when(successEvent.getId()).thenReturn("evt_test_local_integration");
        when(successEvent.getType()).thenReturn("payment_intent.succeeded");
        when(successEvent.getDataObjectDeserializer()).thenReturn(eventData);
        String signedPayload = "{\"id\":\"evt_test_local_integration\"}";
        String testSignature = "t=0,v1=mocked-test-signature";
        when(stripe.verifyWebhook(signedPayload, testSignature)).thenReturn(successEvent);

        mockMvc.perform(post("/api/v1/payments/webhooks/stripe")
                .header("Stripe-Signature", testSignature)
                .contentType(MediaType.APPLICATION_JSON)
                .content(signedPayload))
            .andExpect(status().isOk());
        mockMvc.perform(get("/api/v1/orders/{id}", orderId)
                .header("Authorization", bearer(customerToken)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("CONFIRMED"));
        mockMvc.perform(get("/api/v1/payments/orders/{id}", orderId)
                .header("Authorization", bearer(customerToken)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("CAPTURED"));

        mockMvc.perform(post("/api/v1/products/3/reviews")
                .header("Authorization", bearer(customerToken))
                .contentType(MediaType.APPLICATION_JSON)
                .content(json(Map.of("rating", 5, "title", "Great", "body", "Works as expected."))))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.verifiedPurchase").value(true));
        mockMvc.perform(get("/api/v1/products/3/reviews"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.totalElements").value(1));
    }

    @Test
    void enforcesCustomerAndAdminAuthorizationWithJwtRoles() throws Exception {
        Customer customer = registerCustomer();
        mockMvc.perform(get("/api/v1/admin/dashboard")
                .header("Authorization", bearer(customer.token())))
            .andExpect(status().isForbidden());

        Role adminRole = roleRepository.findByName("ADMIN").orElseThrow();
        User admin = new User();
        admin.setEmail(uniqueEmail("admin"));
        admin.setFullName("Integration Administrator");
        admin.setPasswordHash(passwordEncoder.encode(PASSWORD));
        admin.setRoles(Set.of(adminRole));
        userRepository.saveAndFlush(admin);

        MvcResult login = mockMvc.perform(post("/api/v1/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json(Map.of("email", admin.getEmail(), "password", PASSWORD))))
            .andExpect(status().isOk())
            .andReturn();
        String adminToken = read(login).path("accessToken").asText();
        mockMvc.perform(get("/api/v1/admin/dashboard").header("Authorization", bearer(adminToken)))
            .andExpect(status().isOk());
    }

    @Test
    void serializesConcurrentCheckoutsAgainstRealPostgresStock() throws Exception {
        Product scarceProduct = new Product();
        scarceProduct.setSku("IT-" + UUID.randomUUID().toString().substring(0, 12));
        scarceProduct.setName("Single-stock integration item");
        scarceProduct.setDescription("Created specifically for the PostgreSQL checkout race test.");
        scarceProduct.setBrand("ShopSphere Test");
        scarceProduct.setPrice(new BigDecimal("25.00"));
        scarceProduct.setOriginalPrice(new BigDecimal("25.00"));
        scarceProduct.setCategory(categoryRepository.findById(1L).orElseThrow());
        scarceProduct.setStockQuantity(1);
        scarceProduct.setActive(true);
        scarceProduct = productRepository.saveAndFlush(scarceProduct);
        long productId = scarceProduct.getId();

        Customer first = registerCustomer();
        Customer second = registerCustomer();
        long firstAddress = createAddress(first.token());
        long secondAddress = createAddress(second.token());
        addToCart(first.token(), productId);
        addToCart(second.token(), productId);

        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch start = new CountDownLatch(1);
        ExecutorService workers = Executors.newFixedThreadPool(2);
        try {
            Future<Boolean> firstCheckout = workers.submit(() ->
                attemptCheckout(first.email(), firstAddress, ready, start));
            Future<Boolean> secondCheckout = workers.submit(() ->
                attemptCheckout(second.email(), secondAddress, ready, start));
            assertTrue(ready.await(10, TimeUnit.SECONDS), "Both checkout workers should be ready.");
            start.countDown();
            boolean firstCreated = firstCheckout.get(15, TimeUnit.SECONDS);
            boolean secondCreated = secondCheckout.get(15, TimeUnit.SECONDS);

            assertTrue(firstCreated ^ secondCreated, "Exactly one checkout should reserve the last unit.");
            assertEquals(0, productRepository.findById(productId).orElseThrow().getStockQuantity());
            assertEquals(1, jdbcTemplate.queryForObject("""
                SELECT COUNT(*)
                FROM order_items oi
                JOIN orders o ON o.id = oi.order_id
                WHERE oi.product_id = ?
                """, Integer.class, productId));
        } finally {
            start.countDown();
            workers.shutdownNow();
            assertTrue(workers.awaitTermination(Duration.ofSeconds(5).toMillis(), TimeUnit.MILLISECONDS));
        }
    }

    private boolean attemptCheckout(String email, long addressId, CountDownLatch ready, CountDownLatch start)
        throws Exception {
        ready.countDown();
        if (!start.await(10, TimeUnit.SECONDS)) {
            throw new IllegalStateException("Timed out waiting to start concurrent checkout.");
        }
        try {
            orderService.create(email, new CreateOrderRequest(addressId, PaymentMethod.CARD));
            return true;
        } catch (BadRequestException expectedOutOfStock) {
            return false;
        }
    }

    private Customer registerCustomer() throws Exception {
        String email = uniqueEmail("customer");
        MvcResult result = mockMvc.perform(post("/api/v1/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json(Map.of(
                    "fullName", "Integration Customer",
                    "email", email,
                    "password", PASSWORD
                ))))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.user.roles[0]").value("CUSTOMER"))
            .andReturn();
        return new Customer(email, read(result).path("accessToken").asText());
    }

    private long createAddress(String token) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/v1/addresses")
                .header("Authorization", bearer(token))
                .contentType(MediaType.APPLICATION_JSON)
                .content(json(Map.of(
                    "recipientName", "Integration Customer",
                    "addressLine1", "10 Test Street",
                    "addressLine2", "",
                    "city", "Bengaluru",
                    "region", "Karnataka",
                    "postalCode", "560001",
                    "country", "IN",
                    "phone", "+919876543210",
                    "defaultAddress", true
                ))))
            .andExpect(status().isCreated())
            .andReturn();
        return read(result).path("id").asLong();
    }

    private void addToCart(String token, long productId) throws Exception {
        mockMvc.perform(post("/api/v1/cart/items")
                .header("Authorization", bearer(token))
                .contentType(MediaType.APPLICATION_JSON)
                .content(json(Map.of("productId", productId, "quantity", 1))))
            .andExpect(status().isCreated());
    }

    private String json(Object value) throws Exception {
        return objectMapper.writeValueAsString(value);
    }

    private JsonNode read(MvcResult result) throws Exception {
        return objectMapper.readTree(result.getResponse().getContentAsString());
    }

    private String bearer(String token) {
        return "Bearer " + token;
    }

    private String uniqueEmail(String prefix) {
        return prefix + "+" + UUID.randomUUID() + "@example.test";
    }

    private record Customer(String email, String token) {
    }
}
