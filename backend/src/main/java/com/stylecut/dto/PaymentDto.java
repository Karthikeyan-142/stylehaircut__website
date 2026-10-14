package com.stylecut.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public class PaymentDto {

    public static class CreateOrderRequest {
        @NotNull(message = "Booking ID is required")
        private Long bookingId;

        private Integer amount; // optional override if partial, otherwise fetched authoritatively

        public CreateOrderRequest() {}
        public CreateOrderRequest(Long bookingId, Integer amount) {
            this.bookingId = bookingId;
            this.amount = amount;
        }

        public Long getBookingId() { return bookingId; }
        public void setBookingId(Long bookingId) { this.bookingId = bookingId; }
        public Integer getAmount() { return amount; }
        public void setAmount(Integer amount) { this.amount = amount; }
    }

    public static class CreateOrderResponse {
        private String orderId;
        private Long amountMinor;
        private String currency;
        private String keyId;
        private Long bookingId;

        public CreateOrderResponse() {}
        public CreateOrderResponse(String orderId, Long amountMinor, String currency, String keyId, Long bookingId) {
            this.orderId = orderId;
            this.amountMinor = amountMinor;
            this.currency = currency;
            this.keyId = keyId;
            this.bookingId = bookingId;
        }

        public String getOrderId() { return orderId; }
        public void setOrderId(String orderId) { this.orderId = orderId; }
        public Long getAmountMinor() { return amountMinor; }
        public void setAmountMinor(Long amountMinor) { this.amountMinor = amountMinor; }
        public String getCurrency() { return currency; }
        public void setCurrency(String currency) { this.currency = currency; }
        public String getKeyId() { return keyId; }
        public void setKeyId(String keyId) { this.keyId = keyId; }
        public Long getBookingId() { return bookingId; }
        public void setBookingId(Long bookingId) { this.bookingId = bookingId; }
    }

    public static class PaymentVerificationRequest {
        @NotNull(message = "Booking ID is required")
        private Long bookingId;

        @NotBlank(message = "Razorpay Order ID is required")
        private String razorpay_order_id;

        @NotBlank(message = "Razorpay Payment ID is required")
        private String razorpay_payment_id;

        @NotBlank(message = "Razorpay Signature is required")
        private String razorpay_signature;

        public PaymentVerificationRequest() {}

        public Long getBookingId() { return bookingId; }
        public void setBookingId(Long bookingId) { this.bookingId = bookingId; }
        public String getRazorpay_order_id() { return razorpay_order_id; }
        public void setRazorpay_order_id(String razorpay_order_id) { this.razorpay_order_id = razorpay_order_id; }
        public String getRazorpay_payment_id() { return razorpay_payment_id; }
        public void setRazorpay_payment_id(String razorpay_payment_id) { this.razorpay_payment_id = razorpay_payment_id; }
        public String getRazorpay_signature() { return razorpay_signature; }
        public void setRazorpay_signature(String razorpay_signature) { this.razorpay_signature = razorpay_signature; }
    }

    public static class PaymentVerificationResponse {
        private boolean verified;
        private String message;
        private BookingDto.BookingResponse booking;
        private PaymentSummaryDto payment;

        public PaymentVerificationResponse() {}
        public PaymentVerificationResponse(boolean verified, String message, BookingDto.BookingResponse booking, PaymentSummaryDto payment) {
            this.verified = verified;
            this.message = message;
            this.booking = booking;
            this.payment = payment;
        }

        public boolean isVerified() { return verified; }
        public void setVerified(boolean verified) { this.verified = verified; }
        public String getMessage() { return message; }
        public void setMessage(String message) { this.message = message; }
        public BookingDto.BookingResponse getBooking() { return booking; }
        public void setBooking(BookingDto.BookingResponse booking) { this.booking = booking; }
        public PaymentSummaryDto getPayment() { return payment; }
        public void setPayment(PaymentSummaryDto payment) { this.payment = payment; }
    }

    public static class PaymentSummaryDto {
        private Long id;
        private String gatewayOrderId;
        private String gatewayPaymentId;
        private Long amountMinor;
        private String status;
        private boolean signatureVerified;

        public PaymentSummaryDto() {}
        public PaymentSummaryDto(Long id, String gatewayOrderId, String gatewayPaymentId, Long amountMinor, String status, boolean signatureVerified) {
            this.id = id;
            this.gatewayOrderId = gatewayOrderId;
            this.gatewayPaymentId = gatewayPaymentId;
            this.amountMinor = amountMinor;
            this.status = status;
            this.signatureVerified = signatureVerified;
        }

        public Long getId() { return id; }
        public void setId(Long id) { this.id = id; }
        public String getGatewayOrderId() { return gatewayOrderId; }
        public void setGatewayOrderId(String gatewayOrderId) { this.gatewayOrderId = gatewayOrderId; }
        public String getGatewayPaymentId() { return gatewayPaymentId; }
        public void setGatewayPaymentId(String gatewayPaymentId) { this.gatewayPaymentId = gatewayPaymentId; }
        public Long getAmountMinor() { return amountMinor; }
        public void setAmountMinor(Long amountMinor) { this.amountMinor = amountMinor; }
        public String getStatus() { return status; }
        public void setStatus(String status) { this.status = status; }
        public boolean isSignatureVerified() { return signatureVerified; }
        public void setSignatureVerified(boolean signatureVerified) { this.signatureVerified = signatureVerified; }
    }

    public static class RefundRequest {
        @NotNull(message = "Refund amount is required")
        private Integer amount; // in whole INR

        @NotBlank(message = "Reason is required")
        private String reason;

        public RefundRequest() {}
        public Integer getAmount() { return amount; }
        public void setAmount(Integer amount) { this.amount = amount; }
        public String getReason() { return reason; }
        public void setReason(String reason) { this.reason = reason; }
    }

    public static class RefundResponse {
        private String refundId;
        private Long amountMinor;
        private String status;
        private String message;

        public RefundResponse() {}
        public RefundResponse(String refundId, Long amountMinor, String status, String message) {
            this.refundId = refundId;
            this.amountMinor = amountMinor;
            this.status = status;
            this.message = message;
        }

        public String getRefundId() { return refundId; }
        public void setRefundId(String refundId) { this.refundId = refundId; }
        public Long getAmountMinor() { return amountMinor; }
        public void setAmountMinor(Long amountMinor) { this.amountMinor = amountMinor; }
        public String getStatus() { return status; }
        public void setStatus(String status) { this.status = status; }
        public String getMessage() { return message; }
        public void setMessage(String message) { this.message = message; }
    }
}
