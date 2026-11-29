package com.shopsphere.auth.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.shopsphere.auth.dto.LoginRequest;
import com.shopsphere.auth.dto.RegisterRequest;
import com.shopsphere.cart.model.Cart;
import com.shopsphere.cart.repository.CartRepository;
import com.shopsphere.common.exception.BadRequestException;
import com.shopsphere.common.exception.ConflictException;
import com.shopsphere.security.JwtService;
import com.shopsphere.user.model.Role;
import com.shopsphere.user.model.User;
import com.shopsphere.user.repository.RoleRepository;
import com.shopsphere.user.repository.UserRepository;
import java.util.Optional;
import java.util.Set;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {
    @Mock UserRepository userRepository;
    @Mock RoleRepository roleRepository;
    @Mock CartRepository cartRepository;
    @Mock PasswordEncoder passwordEncoder;
    @Mock AuthenticationManager authenticationManager;
    @Mock JwtService jwtService;

    AuthService authService;

    @BeforeEach
    void setUp() {
        authService = new AuthService(
            userRepository,
            roleRepository,
            cartRepository,
            passwordEncoder,
            authenticationManager,
            jwtService,
            3_600_000L
        );
    }

    @Test
    void registerNormalizesEmailCreatesCartAndIssuesCustomerToken() {
        Role customerRole = role("CUSTOMER");
        when(userRepository.existsByEmailIgnoreCase("ava@example.test")).thenReturn(false);
        when(roleRepository.findByName("CUSTOMER")).thenReturn(Optional.of(customerRole));
        when(passwordEncoder.encode("long-enough-password")).thenReturn("encoded");
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> {
            User saved = invocation.getArgument(0);
            saved.setId(42L);
            return saved;
        });
        when(jwtService.issue(any(UserDetails.class))).thenReturn("signed-token");

        var response = authService.register(new RegisterRequest(
            " Ava Customer ",
            "AVA@example.test",
            "long-enough-password"
        ));

        assertEquals("signed-token", response.accessToken());
        assertEquals(3_600L, response.expiresInSeconds());
        assertEquals("Ava Customer", response.user().fullName());
        assertEquals("ava@example.test", response.user().email());
        assertEquals(java.util.List.of("CUSTOMER"), response.user().roles());

        ArgumentCaptor<User> userCaptor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(userCaptor.capture());
        assertEquals(Set.of(customerRole), userCaptor.getValue().getRoles());
        assertEquals("encoded", userCaptor.getValue().getPasswordHash());
        verify(cartRepository).save(any(Cart.class));
    }

    @Test
    void loginAuthenticatesNormalizedEmailAndIncludesAssignedRoleInJwtPrincipal() {
        Role customerRole = role("CUSTOMER");
        User user = user(11L, "ava@example.test", "encoded", customerRole);
        when(authenticationManager.authenticate(any(UsernamePasswordAuthenticationToken.class)))
            .thenReturn(null);
        when(userRepository.findByEmailIgnoreCase("AVA@example.test")).thenReturn(Optional.of(user));
        when(jwtService.issue(any(UserDetails.class))).thenReturn("signed-token");

        var response = authService.login(new LoginRequest("AVA@example.test", "password"));

        assertEquals("signed-token", response.accessToken());
        ArgumentCaptor<UsernamePasswordAuthenticationToken> authentication =
            ArgumentCaptor.forClass(UsernamePasswordAuthenticationToken.class);
        verify(authenticationManager).authenticate(authentication.capture());
        assertEquals("ava@example.test", authentication.getValue().getName());

        ArgumentCaptor<UserDetails> principal = ArgumentCaptor.forClass(UserDetails.class);
        verify(jwtService).issue(principal.capture());
        assertEquals("ava@example.test", principal.getValue().getUsername());
        assertEquals("ROLE_CUSTOMER", principal.getValue().getAuthorities().iterator().next().getAuthority());
    }

    @Test
    void registrationRejectsDuplicateEmailAndOversizedUtf8Password() {
        when(userRepository.existsByEmailIgnoreCase("ava@example.test")).thenReturn(true);
        assertThrows(ConflictException.class, () -> authService.register(
            new RegisterRequest("Ava", "AVA@example.test", "long-enough-password")
        ));

        assertThrows(BadRequestException.class, () -> authService.register(
            new RegisterRequest("Ava", "ava@example.test", "é".repeat(37))
        ));
        verifyNoInteractions(roleRepository, cartRepository, passwordEncoder, authenticationManager, jwtService);
    }

    private static Role role(String name) {
        Role role = new Role();
        role.setName(name);
        return role;
    }

    private static User user(Long id, String email, String passwordHash, Role role) {
        User user = new User();
        user.setId(id);
        user.setEmail(email);
        user.setFullName("Ava Customer");
        user.setPasswordHash(passwordHash);
        user.setRoles(Set.of(role));
        return user;
    }
}
