package com.jobauto;

import com.jobauto.dto.AuthDto;
import com.jobauto.security.EncryptionService;
import com.jobauto.security.JwtTokenProvider;
import com.jobauto.service.AuthService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("test")
class SecurityAndEncryptionTest {

    @Autowired
    private EncryptionService encryptionService;

    @Autowired
    private AuthService authService;

    @Autowired
    private JwtTokenProvider jwtTokenProvider;

    @Test
    void aes256GcmEncryptsAndDecryptsAndMasksPii() {
        String original = "candidate.secret@example.com";
        String cipher1 = encryptionService.encrypt(original);
        String cipher2 = encryptionService.encrypt(original);

        assertNotNull(cipher1);
        assertNotEquals(original, cipher1);
        assertNotEquals(cipher1, cipher2, "Random IV should produce distinct ciphertexts");
        assertEquals(original, encryptionService.decrypt(cipher1));
        assertEquals("ca***@example.com", encryptionService.maskEmail(original));
        assertEquals("******3210", encryptionService.maskPhone("9876543210"));
    }

    @Test
    void registersAndAuthenticatesUserWithValidJwt() {
        AuthDto.RegisterRequest reg = new AuthDto.RegisterRequest();
        reg.setFullName("Test Candidate");
        reg.setEmail("security.test@example.com");
        reg.setPassword("StrongPass123");

        AuthDto.AuthResponse regResp = authService.register(reg);
        assertNotNull(regResp.getToken());
        assertTrue(jwtTokenProvider.validateToken(regResp.getToken()));
        assertEquals("security.test@example.com", jwtTokenProvider.getUsernameFromToken(regResp.getToken()));

        AuthDto.LoginRequest login = new AuthDto.LoginRequest();
        login.setEmail("security.test@example.com");
        login.setPassword("StrongPass123");
        AuthDto.AuthResponse loginResp = authService.login(login);
        assertTrue(jwtTokenProvider.validateToken(loginResp.getToken()));
    }
}
