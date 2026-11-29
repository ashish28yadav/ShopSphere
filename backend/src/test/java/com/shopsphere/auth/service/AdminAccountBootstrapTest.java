package com.shopsphere.auth.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.shopsphere.user.model.Role;
import com.shopsphere.user.model.User;
import com.shopsphere.user.repository.RoleRepository;
import com.shopsphere.user.repository.UserRepository;
import java.util.Optional;
import java.util.Set;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.security.crypto.password.PasswordEncoder;

class AdminAccountBootstrapTest {
    private UserRepository userRepository;
    private RoleRepository roleRepository;
    private PasswordEncoder passwordEncoder;

    @BeforeEach
    void setUp() {
        userRepository = mock(UserRepository.class);
        roleRepository = mock(RoleRepository.class);
        passwordEncoder = mock(PasswordEncoder.class);
    }

    @Test
    void doesNothingWhenBootstrapCredentialsAreNotConfigured() throws Exception {
        var bootstrap = new AdminAccountBootstrap(userRepository, roleRepository, passwordEncoder, "", "");

        bootstrap.run(new DefaultApplicationArguments(new String[0]));

        verify(userRepository, never()).save(any());
    }

    @Test
    void createsAdminWithEncodedPasswordForAnUnusedEmail() throws Exception {
        Role adminRole = new Role();
        adminRole.setName("ADMIN");
        when(userRepository.findByEmailIgnoreCase("admin@example.com")).thenReturn(Optional.empty());
        when(roleRepository.findByName("ADMIN")).thenReturn(Optional.of(adminRole));
        when(passwordEncoder.encode("strong-password-123")).thenReturn("hashed-password");
        var bootstrap = new AdminAccountBootstrap(
            userRepository, roleRepository, passwordEncoder, " ADMIN@example.com ", "strong-password-123"
        );

        bootstrap.run(new DefaultApplicationArguments(new String[0]));

        var captor = org.mockito.ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(captor.capture());
        assertEquals("admin@example.com", captor.getValue().getEmail());
        assertEquals("hashed-password", captor.getValue().getPasswordHash());
        assertEquals(Set.of(adminRole), captor.getValue().getRoles());
    }

    @Test
    void refusesToPromoteAnExistingCustomerAccount() throws Exception {
        Role customerRole = new Role();
        customerRole.setName("CUSTOMER");
        User customer = new User();
        customer.setRoles(Set.of(customerRole));
        when(userRepository.findByEmailIgnoreCase("person@example.com")).thenReturn(Optional.of(customer));
        var bootstrap = new AdminAccountBootstrap(
            userRepository, roleRepository, passwordEncoder, "person@example.com", "strong-password-123"
        );

        assertThrows(IllegalStateException.class, () -> bootstrap.run(new DefaultApplicationArguments(new String[0])));
        verify(userRepository, never()).save(any());
    }
}
