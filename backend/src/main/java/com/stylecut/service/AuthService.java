package com.stylecut.service;

import com.stylecut.dto.AuthDto;
import com.stylecut.entity.Role;
import com.stylecut.entity.User;
import com.stylecut.enums.RoleName;
import com.stylecut.exception.ResourceNotFoundException;
import com.stylecut.integration.email.EmailOtpService;
import com.stylecut.repository.RoleRepository;
import com.stylecut.repository.UserRepository;
import com.stylecut.security.JwtTokenProvider;
import com.stylecut.security.UserPrincipal;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

@Service
public class AuthService {

    private static final String ADMIN_EMAIL = "admin123@gmail.com";
    private static final String ADMIN_PASSWORD = "admin123";
    private static final int OTP_EXPIRY_MINUTES = 10;
    private static final int MAX_OTP_ATTEMPTS = 5;

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtTokenProvider tokenProvider;
    private final EmailOtpService emailOtpService;
    private final SecureRandom secureRandom = new SecureRandom();
    private final Map<String, OtpRecord> resetOtpStore = new ConcurrentHashMap<>();

    private static class OtpRecord {
        final String otp;
        final Instant expiresAt;
        boolean verified;
        int failedAttempts;

        OtpRecord(String otp, Instant expiresAt) {
            this.otp = otp;
            this.expiresAt = expiresAt;
            this.verified = false;
            this.failedAttempts = 0;
        }
    }

    public AuthService(
            UserRepository userRepository,
            RoleRepository roleRepository,
            PasswordEncoder passwordEncoder,
            AuthenticationManager authenticationManager,
            JwtTokenProvider tokenProvider,
            EmailOtpService emailOtpService) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.tokenProvider = tokenProvider;
        this.emailOtpService = emailOtpService;
    }

    @Transactional
    public User register(AuthDto.RegisterRequest request) {
        String normalizedEmail = request.getEmail().trim().toLowerCase(Locale.ROOT);
        if (ADMIN_EMAIL.equals(normalizedEmail)) {
            throw new IllegalArgumentException("This email is reserved for the salon administrator.");
        }
        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new IllegalArgumentException("Email is already registered.");
        }
        if (userRepository.existsByPhone(request.getPhone().trim())) {
            throw new IllegalArgumentException("Phone number is already registered.");
        }

        User user = new User(
                request.getFullName().trim(),
                normalizedEmail,
                request.getPhone().trim(),
                passwordEncoder.encode(request.getPassword())
        );

        Role customerRole = roleRepository.findByName(RoleName.ROLE_CUSTOMER)
                .orElseGet(() -> roleRepository.save(new Role(RoleName.ROLE_CUSTOMER)));
        user.getRoles().add(customerRole);

        return userRepository.save(user);
    }

    @Transactional
    public AuthDto.AuthResponse login(AuthDto.LoginRequest request) {
        String email = request.getEmail().trim().toLowerCase(Locale.ROOT);
        String password = request.getPassword() != null ? request.getPassword() : "";

        User user;
        boolean isAdminLogin = ADMIN_EMAIL.equals(email);

        if (isAdminLogin) {
            if (!ADMIN_PASSWORD.equals(password)) {
                throw new BadCredentialsException("Invalid admin email or password.");
            }
            Role adminRole = roleRepository.findByName(RoleName.ROLE_ADMIN)
                    .orElseGet(() -> roleRepository.save(new Role(RoleName.ROLE_ADMIN)));

            user = userRepository.findByEmail(ADMIN_EMAIL).orElseGet(() -> {
                String adminPhone = generateUniquePlaceholderPhone("admin123");
                return new User(
                        "Scissors Administrator",
                        ADMIN_EMAIL,
                        adminPhone,
                        passwordEncoder.encode(ADMIN_PASSWORD)
                );
            });
            user.setPasswordHash(passwordEncoder.encode(ADMIN_PASSWORD));
            user.getRoles().clear();
            user.getRoles().add(adminRole);
            user = userRepository.save(user);
        } else {
            // Customers must already be registered and provide matching email + password
            user = userRepository.findByEmail(email)
                    .orElseThrow(() -> new BadCredentialsException("Invalid email or password."));

            if (!passwordEncoder.matches(password, user.getPasswordHash())) {
                throw new BadCredentialsException("Invalid email or password.");
            }

            Role customerRole = roleRepository.findByName(RoleName.ROLE_CUSTOMER)
                    .orElseGet(() -> roleRepository.save(new Role(RoleName.ROLE_CUSTOMER)));

            boolean hasAdminRole = user.getRoles().stream().anyMatch(r -> r.getName() == RoleName.ROLE_ADMIN);
            boolean hasCustomerRole = user.getRoles().stream().anyMatch(r -> r.getName() == RoleName.ROLE_CUSTOMER);
            if (hasAdminRole || !hasCustomerRole) {
                // Ensure non-admin emails can never hold ADMIN role and always hold CUSTOMER role
                user.getRoles().clear();
                user.getRoles().add(customerRole);
                user = userRepository.save(user);
            }
        }

        UserPrincipal principal = UserPrincipal.create(user);
        Authentication authentication = new UsernamePasswordAuthenticationToken(
                principal, null, principal.getAuthorities()
        );
        SecurityContextHolder.getContext().setAuthentication(authentication);
        String jwt = tokenProvider.generateToken(authentication);

        List<String> roles = isAdminLogin
                ? Collections.singletonList("ROLE_ADMIN")
                : Collections.singletonList("ROLE_CUSTOMER");
        String primaryRole = isAdminLogin ? "ROLE_ADMIN" : "ROLE_CUSTOMER";

        return new AuthDto.AuthResponse(
                jwt,
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getPhone(),
                primaryRole,
                roles
        );
    }

    private String generateUniquePlaceholderPhone(String seed) {
        long hash = Math.abs((long) seed.hashCode());
        for (int attempt = 0; attempt < 20; attempt++) {
            String candidate = String.format("+919%09d", (hash + attempt) % 1_000_000_000L);
            if (!userRepository.existsByPhone(candidate)) {
                return candidate;
            }
        }
        return "+919" + String.format("%09d", System.currentTimeMillis() % 1_000_000_000L);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> sendForgotPasswordOtp(String rawEmail) {
        String email = rawEmail.trim().toLowerCase(Locale.ROOT);
        if (ADMIN_EMAIL.equals(email)) {
            throw new IllegalArgumentException("Admin credentials are fixed and cannot be changed here.");
        }

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("No registered account found with this email."));

        String otp = String.format("%06d", secureRandom.nextInt(1_000_000));
        resetOtpStore.put(email, new OtpRecord(otp, Instant.now().plus(OTP_EXPIRY_MINUTES, ChronoUnit.MINUTES)));

        boolean simulated = emailOtpService.sendPasswordResetOtp(email, user.getFullName(), otp);

        Map<String, Object> payload = new HashMap<>();
        payload.put("simulated", simulated);
        payload.put("message", simulated
                ? "OTP generated in simulated mail mode (configure MAIL_USERNAME/MAIL_PASSWORD for real email)."
                : "OTP sent to " + email + ". Please check your inbox.");
        if (simulated) {
            payload.put("demoOtp", otp);
        }
        return payload;
    }

    public void verifyForgotPasswordOtp(String rawEmail, String rawOtp) {
        String email = rawEmail.trim().toLowerCase(Locale.ROOT);
        if (ADMIN_EMAIL.equals(email)) {
            throw new IllegalArgumentException("Admin credentials are fixed and cannot be changed here.");
        }
        OtpRecord record = getValidOtpRecord(email, rawOtp);
        record.verified = true;
    }

    @Transactional
    public void resetPasswordWithOtp(AuthDto.ForgotPasswordResetRequest request) {
        String email = request.getEmail().trim().toLowerCase(Locale.ROOT);
        if (ADMIN_EMAIL.equals(email)) {
            throw new IllegalArgumentException("Admin credentials are fixed and cannot be changed here.");
        }

        OtpRecord record = getValidOtpRecord(email, request.getOtp());
        if (!record.verified) {
            throw new IllegalArgumentException("Please verify your email OTP before changing password.");
        }

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("No registered account found with this email."));

        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);
        resetOtpStore.remove(email);
    }

    private OtpRecord getValidOtpRecord(String email, String rawOtp) {
        OtpRecord record = resetOtpStore.get(email);
        if (record == null) {
            throw new IllegalArgumentException("No active OTP for this email. Please click Send OTP first.");
        }
        if (Instant.now().isAfter(record.expiresAt)) {
            resetOtpStore.remove(email);
            throw new IllegalArgumentException("OTP has expired. Please request a new OTP.");
        }
        if (record.failedAttempts >= MAX_OTP_ATTEMPTS) {
            resetOtpStore.remove(email);
            throw new IllegalArgumentException("Too many invalid OTP attempts. Please request a new OTP.");
        }
        String candidate = rawOtp != null ? rawOtp.trim() : "";
        if (!record.otp.equals(candidate)) {
            record.failedAttempts++;
            throw new IllegalArgumentException("Invalid OTP code. Please check your mail and try again.");
        }
        return record;
    }

    @Transactional(readOnly = true)
    public User getProfile(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + userId));
    }

    @Transactional
    public User updateProfile(Long userId, AuthDto.ProfileUpdateRequest request) {
        User user = getProfile(userId);
        if (request.getFullName() != null && !request.getFullName().isBlank()) {
            user.setFullName(request.getFullName().trim());
        }
        if (request.getPhone() != null && !request.getPhone().isBlank()) {
            user.setPhone(request.getPhone().trim());
        }
        return userRepository.save(user);
    }
}
