package com.stylecut.controller;

import com.stylecut.dto.PaymentDto;
import com.stylecut.service.PaymentService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    @PostMapping("/create-order")
    public ResponseEntity<PaymentDto.CreateOrderResponse> createPaymentOrder(@Valid @RequestBody PaymentDto.CreateOrderRequest request) {
        return ResponseEntity.ok(paymentService.createPaymentOrder(request));
    }

    @PostMapping("/verify")
    public ResponseEntity<PaymentDto.PaymentVerificationResponse> verifyPayment(@Valid @RequestBody PaymentDto.PaymentVerificationRequest request) {
        return ResponseEntity.ok(paymentService.verifyPayment(request));
    }

    @PostMapping("/webhook")
    public ResponseEntity<String> handleRazorpayWebhook(
            @RequestBody String rawPayload,
            @RequestHeader(value = "X-Razorpay-Signature", required = false) String signature) {
        paymentService.processWebhook(rawPayload, signature);
        return ResponseEntity.ok("OK");
    }

    @PostMapping("/{paymentId}/refund")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<PaymentDto.RefundResponse> refundPayment(
            @PathVariable Long paymentId,
            @Valid @RequestBody PaymentDto.RefundRequest request) {
        return ResponseEntity.ok(paymentService.processRefund(paymentId, request));
    }
}
