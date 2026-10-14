package com.stylecut;

import com.stylecut.dto.AuthDto;
import com.stylecut.entity.Role;
import com.stylecut.entity.User;
import com.stylecut.enums.RoleName;
import com.stylecut.repository.RoleRepository;
import com.stylecut.repository.UserRepository;
import com.stylecut.service.AuthService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
public class AuthServiceTest {

    @Autowired
    private AuthService authService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private RoleRepository roleRepository;

    @BeforeEach
    void setUp() {
        roleRepository.save(new Role(RoleName.ROLE_CUSTOMER));
        roleRepository.save(new Role(RoleName.ROLE_ADMIN));
    }

    @Test
    void testCustomerRegistrationSuccess() {
        AuthDto.RegisterRequest req = new AuthDto.RegisterRequest(
                "Karthik Test",
                "karthik@test.com",
                "+919876543219",
                "Secret@123"
        );

        User registered = authService.register(req);
        assertNotNull(registered.getId());
        assertEquals("karthik@test.com", registered.getEmail());
        assertNotEquals("Secret@123", registered.getPasswordHash()); // verify BCrypt hash
    }

    @Test
    void testDuplicateEmailRegistrationThrowsException() {
        AuthDto.RegisterRequest req1 = new AuthDto.RegisterRequest(
                "User One", "dup@test.com", "+919876500001", "Password123"
        );
        authService.register(req1);

        AuthDto.RegisterRequest req2 = new AuthDto.RegisterRequest(
                "User Two", "dup@test.com", "+919876500002", "Password123"
        );

        assertThrows(IllegalArgumentException.class, () -> authService.register(req2));
    }

    @Test
    void testSuccessfulLoginReturnsJwt() {
        AuthDto.RegisterRequest reg = new AuthDto.RegisterRequest(
                "Login User", "login@test.com", "+919876500003", "ValidPass123"
        );
        authService.register(reg);

        AuthDto.LoginRequest login = new AuthDto.LoginRequest("login@test.com", "ValidPass123");
        AuthDto.AuthResponse res = authService.login(login);

        assertNotNull(res.getToken());
        assertEquals("login@test.com", res.getEmail());
    }

    @Test
    void testInvalidPasswordThrowsException() {
        AuthDto.RegisterRequest reg = new AuthDto.RegisterRequest(
                "Login User 2", "login2@test.com", "+919876500004", "ValidPass123"
        );
        authService.register(reg);

        AuthDto.LoginRequest login = new AuthDto.LoginRequest("login2@test.com", "WrongPassword");
        assertThrows(BadCredentialsException.class, () -> authService.login(login));
    }
}
