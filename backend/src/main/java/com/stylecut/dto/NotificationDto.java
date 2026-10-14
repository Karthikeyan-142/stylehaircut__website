package com.stylecut.dto;

public class NotificationDto {

    public static class NotificationLogDto {
        private Long id;
        private String bookingReference;
        private String eventType;
        private String recipientPhone;
        private String providerMessageId;
        private String deliveryStatus;
        private int attemptCount;
        private String lastErrorCode;
        private String createdAt;

        public NotificationLogDto() {}

        public Long getId() { return id; }
        public void setId(Long id) { this.id = id; }
        public String getBookingReference() { return bookingReference; }
        public void setBookingReference(String bookingReference) { this.bookingReference = bookingReference; }
        public String getEventType() { return eventType; }
        public void setEventType(String eventType) { this.eventType = eventType; }
        public String getRecipientPhone() { return recipientPhone; }
        public void setRecipientPhone(String recipientPhone) { this.recipientPhone = recipientPhone; }
        public String getProviderMessageId() { return providerMessageId; }
        public void setProviderMessageId(String providerMessageId) { this.providerMessageId = providerMessageId; }
        public String getDeliveryStatus() { return deliveryStatus; }
        public void setDeliveryStatus(String deliveryStatus) { this.deliveryStatus = deliveryStatus; }
        public int getAttemptCount() { return attemptCount; }
        public void setAttemptCount(int attemptCount) { this.attemptCount = attemptCount; }
        public String getLastErrorCode() { return lastErrorCode; }
        public void setLastErrorCode(String lastErrorCode) { this.lastErrorCode = lastErrorCode; }
        public String getCreatedAt() { return createdAt; }
        public void setCreatedAt(String createdAt) { this.createdAt = createdAt; }
    }
}
