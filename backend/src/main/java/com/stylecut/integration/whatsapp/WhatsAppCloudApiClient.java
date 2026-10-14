package com.stylecut.integration.whatsapp;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.*;

@Service
public class WhatsAppCloudApiClient {

    private static final Logger log = LoggerFactory.getLogger(WhatsAppCloudApiClient.class);

    private final String apiToken;
    private final String phoneNumberId;
    private final String apiVersion;
    private final String apiEndpoint;
    private final String ownerPhone;
    private final String salonName;
    private final RestTemplate restTemplate;

    public WhatsAppCloudApiClient(
            @Value("${whatsapp.api.token:}") String apiToken,
            @Value("${whatsapp.api.phone-number-id:}") String phoneNumberId,
            @Value("${whatsapp.api.version:v20.0}") String apiVersion,
            @Value("${whatsapp.api.endpoint:https://graph.facebook.com}") String apiEndpoint,
            @Value("${whatsapp.salon.owner-phone:+919876543210}") String ownerPhone,
            @Value("${whatsapp.salon.name:Scissors Barbershop}") String salonName) {
        this.apiToken = apiToken;
        this.phoneNumberId = phoneNumberId;
        this.apiVersion = apiVersion;
        this.apiEndpoint = apiEndpoint;
        this.ownerPhone = ownerPhone;
        this.salonName = salonName;
        this.restTemplate = new RestTemplate();
    }

    public String getOwnerPhone() {
        return ownerPhone;
    }

    /**
     * Sends customer payment and booking confirmation via WhatsApp Cloud API.
     */
    public String sendCustomerConfirmation(
            String customerPhone,
            String customerName,
            String bookingId,
            String serviceName,
            String hairstyleName,
            String barberName,
            String appointmentDate,
            String appointmentTime,
            String totalAmount,
            String amountPaid,
            String balanceDue,
            String paymentStatus,
            String transactionRef) {

        String formattedPhone = sanitizePhoneNumber(customerPhone);

        String messageBody = String.format(
            "Hello %s!\n\n" +
            "Your payment for StyleCut has been verified.\n\n" +
            "Booking ID: %s\n" +
            "Service: %s\n" +
            "Hairstyle: %s\n" +
            "Barber: %s\n" +
            "Appointment Date: %s\n" +
            "Appointment Time: %s\n\n" +
            "Total Booking Amount: ₹%s\n" +
            "Amount Paid: ₹%s\n" +
            "Balance Due: ₹%s\n\n" +
            "Payment Status: %s\n" +
            "Transaction Reference: %s\n\n" +
            "Thank you for choosing %s!\n" +
            "Please contact us if you need assistance.",
            customerName, bookingId, serviceName, hairstyleName, barberName,
            appointmentDate, appointmentTime, totalAmount, amountPaid, balanceDue,
            paymentStatus, transactionRef, salonName
        );

        return sendTextMessage(formattedPhone, messageBody);
    }

    /**
     * Sends salon owner notification after a new booking or verified payment.
     */
    public String sendSalonOwnerAlert(
            String bookingId,
            String customerName,
            String customerPhone,
            String serviceName,
            String hairstyleName,
            String barberName,
            String appointmentDate,
            String appointmentTime,
            String totalAmount,
            String amountPaid,
            String balanceDue,
            String paymentStatus,
            String transactionRef) {

        String messageBody = String.format(
            "STYLECUT — BOOKING AND PAYMENT UPDATE\n\n" +
            "Booking ID: %s\n" +
            "Customer: %s\n" +
            "Customer Phone: %s\n" +
            "Service: %s\n" +
            "Hairstyle: %s\n" +
            "Barber: %s\n" +
            "Appointment: %s at %s\n\n" +
            "Booking Amount: ₹%s\n" +
            "Amount Paid: ₹%s\n" +
            "Balance Due: ₹%s\n" +
            "Payment Status: %s\n" +
            "Transaction Reference: %s\n\n" +
            "Please check the admin dashboard for full booking details.",
            bookingId, customerName, customerPhone, serviceName, hairstyleName,
            barberName, appointmentDate, appointmentTime, totalAmount, amountPaid,
            balanceDue, paymentStatus, transactionRef
        );

        return sendTextMessage(sanitizePhoneNumber(ownerPhone), messageBody);
    }

    /**
     * Dispatches text payload via official Cloud API, or generates simulated ID if credentials are not configured.
     */
    public String sendTextMessage(String recipientPhone, String text) {
        if (apiToken == null || apiToken.isBlank() || apiToken.startsWith("EAAB...") 
                || apiToken.toLowerCase().contains("mock") || apiToken.toLowerCase().contains("test")
                || phoneNumberId == null || phoneNumberId.isBlank() || phoneNumberId.toLowerCase().contains("mock")) {
            log.info("WhatsApp Cloud API simulated mode for {}. Message length: {} chars.", recipientPhone, text.length());
            return "wamid.simulated_" + UUID.randomUUID().toString().substring(0, 16);
        }

        try {
            String url = String.format("%s/%s/%s/messages", apiEndpoint, apiVersion, phoneNumberId);

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.setBearerAuth(apiToken);

            Map<String, Object> textObj = new HashMap<>();
            textObj.put("body", text);

            Map<String, Object> payload = new HashMap<>();
            payload.put("messaging_product", "whatsapp");
            payload.put("to", recipientPhone);
            payload.put("type", "text");
            payload.put("text", textObj);

            HttpEntity<Map<String, Object>> request = new HttpEntity<>(payload, headers);
            ResponseEntity<Map> response = restTemplate.postForEntity(url, request, Map.class);

            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                List<Map<String, Object>> messages = (List<Map<String, Object>>) response.getBody().get("messages");
                if (messages != null && !messages.isEmpty()) {
                    return (String) messages.get(0).get("id");
                }
            }
            return "wamid.dispatched_" + UUID.randomUUID();
        } catch (Exception e) {
            log.error("Failed to send WhatsApp message to {}: {}", recipientPhone, e.getMessage());
            throw new RuntimeException("WhatsApp API transmission failed: " + e.getMessage(), e);
        }
    }

    /**
     * Builds standard WhatsApp click-to-chat URL with prefilled text message.
     */
    public String buildClickToChatUrl(String phone, String text) {
        String sanitized = sanitizePhoneNumber(phone);
        String encoded = URLEncoder.encode(text, StandardCharsets.UTF_8);
        return String.format("https://wa.me/%s?text=%s", sanitized, encoded);
    }

    private String sanitizePhoneNumber(String phone) {
        if (phone == null) return "";
        String cleaned = phone.replaceAll("[^0-9]", "");
        // If 10 digits (India domestic), prepend country code 91
        if (cleaned.length() == 10) {
            return "91" + cleaned;
        }
        return cleaned;
    }
}
