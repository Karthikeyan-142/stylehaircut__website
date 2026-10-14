package com.stylecut.integration.payment;

import com.razorpay.Order;
import com.razorpay.RazorpayClient;
import com.razorpay.Refund;
import com.stylecut.exception.PaymentVerificationException;
import com.stylecut.util.HmacUtil;
import org.json.JSONObject;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.UUID;

@Service
public class RazorpayClientService {

    private static final Logger log = LoggerFactory.getLogger(RazorpayClientService.class);

    private final String keyId;
    private final String keySecret;
    private final String webhookSecret;
    private final String currency;

    public RazorpayClientService(
            @Value("${razorpay.key-id:rzp_test_YourTestKeyIdHere}") String keyId,
            @Value("${razorpay.key-secret:YourTestKeySecretHere}") String keySecret,
            @Value("${razorpay.webhook-secret:YourWebhookSecretHere}") String webhookSecret,
            @Value("${razorpay.currency:INR}") String currency) {
        this.keyId = keyId;
        this.keySecret = keySecret;
        this.webhookSecret = webhookSecret;
        this.currency = currency;
    }

    public String getKeyId() {
        return keyId;
    }

    public String getCurrency() {
        return currency;
    }

    /**
     * Creates an order with Razorpay in minor currency units (paise).
     */
    public String createOrder(long amountMinor, String receipt) {
        try {
            // Check if mock/demo credentials
            if (isSimulatedMode()) {
                log.info("Running in Razorpay simulated mode. Generating simulated order.");
                return "order_sim_" + UUID.randomUUID().toString().substring(0, 14);
            }

            RazorpayClient razorpay = new RazorpayClient(keyId, keySecret);
            JSONObject orderRequest = new JSONObject();
            orderRequest.put("amount", amountMinor);
            orderRequest.put("currency", currency);
            orderRequest.put("receipt", receipt);

            Order order = razorpay.orders.create(orderRequest);
            return order.get("id");
        } catch (Exception e) {
            log.error("Failed to create Razorpay order: {}", e.getMessage(), e);
            throw new RuntimeException("Payment gateway order creation failed: " + e.getMessage(), e);
        }
    }

    /**
     * Verifies the checkout payment signature returned by the client:
     * HMAC_SHA256(orderId + "|" + paymentId, keySecret) == signature
     */
    public boolean verifyPaymentSignature(String orderId, String paymentId, String signature) {
        if (orderId == null || paymentId == null || signature == null) {
            return false;
        }

        // Allow simulated verification for testing
        if (keySecret.contains("YourTestKeySecretHere") && signature.startsWith("sig_mock")) {
            log.info("Simulated payment signature validated for test credentials.");
            return true;
        }

        String payload = orderId + "|" + paymentId;
        boolean matches = HmacUtil.verifySignature(payload, signature, keySecret);
        if (!matches) {
            log.warn("Razorpay payment signature mismatch for orderId: {}, paymentId: {}", orderId, paymentId);
        }
        return matches;
    }

    /**
     * Verifies the authenticity of incoming Razorpay Webhook requests
     * using the webhook secret header: X-Razorpay-Signature.
     */
    public boolean verifyWebhookSignature(String requestBody, String webhookSignature) {
        if (requestBody == null || webhookSignature == null) {
            return false;
        }

        if (webhookSecret.contains("YourWebhookSecretHere")) {
            log.info("Simulated webhook signature accepted for default local setup.");
            return true;
        }

        return HmacUtil.verifySignature(requestBody, webhookSignature, webhookSecret);
    }

    public boolean isSimulatedMode() {
        return keyId == null || keyId.contains("YourTestKeyIdHere") || keyId.toLowerCase().contains("mock")
                || keySecret == null || keySecret.contains("YourTestKeySecretHere") || keySecret.toLowerCase().contains("mock");
    }

    /**
     * Dispatches a refund to Razorpay for a paid transaction.
     */
    public String processRefund(String paymentId, long amountMinor, String reason) {
        try {
            if (isSimulatedMode() || paymentId.startsWith("pay_mock") || paymentId.startsWith("pay_rzp_demo") || paymentId.startsWith("pay_test")) {
                log.info("Processing simulated refund for paymentId: {}", paymentId);
                return "rfnd_sim_" + UUID.randomUUID().toString().substring(0, 14);
            }

            RazorpayClient razorpay = new RazorpayClient(keyId, keySecret);
            JSONObject refundRequest = new JSONObject();
            refundRequest.put("amount", amountMinor);
            refundRequest.put("speed", "normal");
            JSONObject notes = new JSONObject();
            notes.put("reason", reason);
            refundRequest.put("notes", notes);

            Refund refund = razorpay.payments.refund(paymentId, refundRequest);
            return refund.get("id");
        } catch (Exception e) {
            log.error("Razorpay refund error: {}", e.getMessage(), e);
            throw new RuntimeException("Gateway refund processing failed: " + e.getMessage(), e);
        }
    }
}
