package com.stylecut.service;

import com.stylecut.dto.NotificationDto;
import com.stylecut.entity.Booking;
import com.stylecut.entity.NotificationLog;
import com.stylecut.enums.NotificationStatus;
import com.stylecut.integration.whatsapp.WhatsAppCloudApiClient;
import com.stylecut.repository.NotificationLogRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class NotificationService {

    private static final Logger log = LoggerFactory.getLogger(NotificationService.class);

    private final WhatsAppCloudApiClient whatsAppClient;
    private final NotificationLogRepository notificationLogRepository;

    public NotificationService(
            WhatsAppCloudApiClient whatsAppClient,
            NotificationLogRepository notificationLogRepository) {
        this.whatsAppClient = whatsAppClient;
        this.notificationLogRepository = notificationLogRepository;
    }

    /**
     * Sends customer and salon owner notification upon confirmed or paid booking.
     */
    public void notifyPaymentVerified(Booking booking, String transactionRef) {
        try {
            String customerName = booking.getCustomerName();
            String customerPhone = booking.getCustomerPhone();
            String bookingRef = booking.getBookingReference();
            String serviceName = booking.getService().getName();
            String hairstyleName = (booking.getHairstyle() != null) ? booking.getHairstyle().getName() : "Barber Consultation";
            String barberName = (booking.getBarber() != null) ? booking.getBarber().getName() : "Assigned Master Barber";
            String date = booking.getAppointmentDate().toString();
            String time = booking.getStartTime().toString();
            String total = String.valueOf(booking.getTotalAmount());
            String paid = String.valueOf(booking.getAmountPaid());
            String balanceDue = String.valueOf(booking.getTotalAmount() - booking.getAmountPaid());
            String paymentStatus = booking.getPaymentStatus().name();

            // 1. Customer Notification
            NotificationLog customerLog = new NotificationLog();
            customerLog.setBooking(booking);
            customerLog.setEventType("PAYMENT_VERIFIED");
            customerLog.setRecipientPhone(customerPhone);
            customerLog.setDeliveryStatus(NotificationStatus.PENDING);

            try {
                String messageId = whatsAppClient.sendCustomerConfirmation(
                        customerPhone, customerName, bookingRef, serviceName,
                        hairstyleName, barberName, date, time, total, paid, balanceDue,
                        paymentStatus, transactionRef
                );
                customerLog.setProviderMessageId(messageId);
                customerLog.setDeliveryStatus(NotificationStatus.DELIVERED);
            } catch (Exception e) {
                log.warn("Customer WhatsApp send failed: {}", e.getMessage());
                customerLog.setDeliveryStatus(NotificationStatus.FAILED);
                customerLog.setLastErrorCode(e.getMessage());
            }
            notificationLogRepository.save(customerLog);

            // 2. Salon Owner Notification
            NotificationLog ownerLog = new NotificationLog();
            ownerLog.setBooking(booking);
            ownerLog.setEventType("SALON_OWNER_ALERT");
            ownerLog.setRecipientPhone(whatsAppClient.getOwnerPhone());
            ownerLog.setDeliveryStatus(NotificationStatus.PENDING);

            try {
                String ownerMessageId = whatsAppClient.sendSalonOwnerAlert(
                        bookingRef, customerName, customerPhone, serviceName,
                        hairstyleName, barberName, date, time, total, paid, balanceDue,
                        paymentStatus, transactionRef
                );
                ownerLog.setProviderMessageId(ownerMessageId);
                ownerLog.setDeliveryStatus(NotificationStatus.DELIVERED);
            } catch (Exception e) {
                log.warn("Salon owner WhatsApp send failed: {}", e.getMessage());
                ownerLog.setDeliveryStatus(NotificationStatus.FAILED);
                ownerLog.setLastErrorCode(e.getMessage());
            }
            notificationLogRepository.save(ownerLog);

        } catch (Exception e) {
            log.error("Notification pipeline error: {}", e.getMessage(), e);
        }
    }

    @Transactional(readOnly = true)
    public List<NotificationDto.NotificationLogDto> getAllLogs() {
        DateTimeFormatter fmt = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");
        return notificationLogRepository.findAll().stream()
                .map(logItem -> {
                    NotificationDto.NotificationLogDto dto = new NotificationDto.NotificationLogDto();
                    dto.setId(logItem.getId());
                    dto.setBookingReference(logItem.getBooking() != null ? logItem.getBooking().getBookingReference() : "N/A");
                    dto.setEventType(logItem.getEventType());
                    dto.setRecipientPhone(logItem.getRecipientPhone());
                    dto.setProviderMessageId(logItem.getProviderMessageId());
                    dto.setDeliveryStatus(logItem.getDeliveryStatus().name());
                    dto.setAttemptCount(logItem.getAttemptCount());
                    dto.setLastErrorCode(logItem.getLastErrorCode());
                    dto.setCreatedAt(logItem.getCreatedAt() != null ? logItem.getCreatedAt().format(fmt) : "");
                    return dto;
                })
                .collect(Collectors.toList());
    }

    @Transactional
    public void retryNotification(Long logId) {
        NotificationLog notifLog = notificationLogRepository.findById(logId)
                .orElseThrow(() -> new IllegalArgumentException("Notification log not found: " + logId));

        notifLog.setAttemptCount(notifLog.getAttemptCount() + 1);
        try {
            String newId = whatsAppClient.sendTextMessage(notifLog.getRecipientPhone(), "Reminder update for your Scissors haircut booking.");
            notifLog.setProviderMessageId(newId);
            notifLog.setDeliveryStatus(NotificationStatus.DELIVERED);
            notifLog.setLastErrorCode(null);
        } catch (Exception e) {
            notifLog.setDeliveryStatus(NotificationStatus.FAILED);
            notifLog.setLastErrorCode(e.getMessage());
        }
        notificationLogRepository.save(notifLog);
    }
}
