package com.stylecut.integration.email;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class EmailOtpService {

    private static final Logger log = LoggerFactory.getLogger(EmailOtpService.class);

    private final JavaMailSender mailSender;
    private final String mailUsername;
    private final String mailPassword;
    private final String fromAddress;

    public EmailOtpService(
            @Autowired(required = false) JavaMailSender mailSender,
            @Value("${spring.mail.username:}") String mailUsername,
            @Value("${spring.mail.password:}") String mailPassword,
            @Value("${app.mail.from:no-reply@stylecut.in}") String fromAddress) {
        this.mailSender = mailSender;
        this.mailUsername = mailUsername != null ? mailUsername.trim() : "";
        this.mailPassword = mailPassword != null ? mailPassword.trim() : "";
        this.fromAddress = (fromAddress != null && !fromAddress.isBlank()) ? fromAddress.trim() : "no-reply@stylecut.in";
    }

    /**
     * Sends a 6-digit password reset OTP via SMTP if mail credentials are configured;
     * otherwise runs in simulated dev mode so local setups work cleanly.
     *
     * @return true if sent in simulated mode, false if sent over real SMTP.
     */
    public boolean sendPasswordResetOtp(String toEmail, String customerName, String otp) {
        boolean smtpConfigured = mailSender != null && !mailUsername.isEmpty() && !mailPassword.isEmpty();

        if (!smtpConfigured) {
            log.info("[EMAIL OTP - SIMULATED MODE] To: {} | Customer: {} | OTP: {} (expires in 10 minutes)",
                    toEmail, customerName, otp);
            return true;
        }

        try {
            SimpleMailMessage msg = new SimpleMailMessage();
            msg.setFrom(fromAddress.isEmpty() ? mailUsername : fromAddress);
            msg.setTo(toEmail);
            msg.setSubject("StyleCut by Scissors - Password Reset OTP");
            msg.setText(
                    "Hello " + (customerName != null && !customerName.isBlank() ? customerName : "Customer") + ",\n\n" +
                    "We received a request to reset your StyleCut account password.\n" +
                    "Your 6-digit OTP code is: " + otp + "\n\n" +
                    "This code is valid for 10 minutes. Do not share this code with anyone.\n\n" +
                    "- StyleCut by Scissors"
            );
            mailSender.send(msg);
            log.info("[EMAIL OTP] Real OTP email sent via SMTP to {}", toEmail);
            return false;
        } catch (MailException ex) {
            log.error("[EMAIL OTP] Failed to send SMTP email to {}: {}", toEmail, ex.getMessage());
            throw new IllegalStateException("Could not send OTP email via mail server. Verify SMTP credentials.");
        }
    }
}
