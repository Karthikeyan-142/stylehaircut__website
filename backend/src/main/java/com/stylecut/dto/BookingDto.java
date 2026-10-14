package com.stylecut.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

public class BookingDto {

    public static class BookingRequest {
        @NotNull(message = "Service ID is required")
        private Long serviceId;

        private Long barberId;
        private Long hairstyleId;

        @NotNull(message = "Appointment date is required")
        private LocalDate appointmentDate;

        @NotBlank(message = "Start time is required")
        private String startTime; // "10:30"

        @NotBlank(message = "Customer name is required")
        private String customerName;

        @NotBlank(message = "Customer phone is required")
        private String customerPhone;

        @NotBlank(message = "Customer email is required")
        private String customerEmail;

        private String paymentOption = "ONLINE_FULL";

        public BookingRequest() {}

        public Long getServiceId() { return serviceId; }
        public void setServiceId(Long serviceId) { this.serviceId = serviceId; }
        public Long getBarberId() { return barberId; }
        public void setBarberId(Long barberId) { this.barberId = barberId; }
        public Long getHairstyleId() { return hairstyleId; }
        public void setHairstyleId(Long hairstyleId) { this.hairstyleId = hairstyleId; }
        public LocalDate getAppointmentDate() { return appointmentDate; }
        public void setAppointmentDate(LocalDate appointmentDate) { this.appointmentDate = appointmentDate; }
        public String getStartTime() { return startTime; }
        public void setStartTime(String startTime) { this.startTime = startTime; }
        public String getCustomerName() { return customerName; }
        public void setCustomerName(String customerName) { this.customerName = customerName; }
        public String getCustomerPhone() { return customerPhone; }
        public void setCustomerPhone(String customerPhone) { this.customerPhone = customerPhone; }
        public String getCustomerEmail() { return customerEmail; }
        public void setCustomerEmail(String customerEmail) { this.customerEmail = customerEmail; }
        public String getPaymentOption() { return paymentOption; }
        public void setPaymentOption(String paymentOption) { this.paymentOption = paymentOption; }
    }

    public static class BookingResponse {
        private Long id;
        private String bookingReference;
        private String serviceName;
        private String hairstyleName;
        private String barberName;
        private LocalDate appointmentDate;
        private String startTime;
        private String endTime;
        private Integer totalAmount;
        private Integer amountPaid;
        private Integer balanceDue;
        private String bookingStatus;
        private String paymentStatus;
        private String paymentOption;
        private String customerName;
        private String customerPhone;
        private String customerEmail;
        private String transactionReference;

        public BookingResponse() {}

        public Long getId() { return id; }
        public void setId(Long id) { this.id = id; }
        public String getBookingReference() { return bookingReference; }
        public void setBookingReference(String bookingReference) { this.bookingReference = bookingReference; }
        public String getServiceName() { return serviceName; }
        public void setServiceName(String serviceName) { this.serviceName = serviceName; }
        public String getHairstyleName() { return hairstyleName; }
        public void setHairstyleName(String hairstyleName) { this.hairstyleName = hairstyleName; }
        public String getBarberName() { return barberName; }
        public void setBarberName(String barberName) { this.barberName = barberName; }
        public LocalDate getAppointmentDate() { return appointmentDate; }
        public void setAppointmentDate(LocalDate appointmentDate) { this.appointmentDate = appointmentDate; }
        public String getStartTime() { return startTime; }
        public void setStartTime(String startTime) { this.startTime = startTime; }
        public String getEndTime() { return endTime; }
        public void setEndTime(String endTime) { this.endTime = endTime; }
        public Integer getTotalAmount() { return totalAmount; }
        public void setTotalAmount(Integer totalAmount) { this.totalAmount = totalAmount; }
        public Integer getAmountPaid() { return amountPaid; }
        public void setAmountPaid(Integer amountPaid) { this.amountPaid = amountPaid; }
        public Integer getBalanceDue() { return balanceDue; }
        public void setBalanceDue(Integer balanceDue) { this.balanceDue = balanceDue; }
        public String getBookingStatus() { return bookingStatus; }
        public void setBookingStatus(String bookingStatus) { this.bookingStatus = bookingStatus; }
        public String getPaymentStatus() { return paymentStatus; }
        public void setPaymentStatus(String paymentStatus) { this.paymentStatus = paymentStatus; }
        public String getPaymentOption() { return paymentOption; }
        public void setPaymentOption(String paymentOption) { this.paymentOption = paymentOption; }
        public String getCustomerName() { return customerName; }
        public void setCustomerName(String customerName) { this.customerName = customerName; }
        public String getCustomerPhone() { return customerPhone; }
        public void setCustomerPhone(String customerPhone) { this.customerPhone = customerPhone; }
        public String getCustomerEmail() { return customerEmail; }
        public void setCustomerEmail(String customerEmail) { this.customerEmail = customerEmail; }
        public String getTransactionReference() { return transactionReference; }
        public void setTransactionReference(String transactionReference) { this.transactionReference = transactionReference; }
    }

    public static class AvailabilitySlotDto {
        private String time;
        private boolean available;

        public AvailabilitySlotDto() {}
        public AvailabilitySlotDto(String time, boolean available) {
            this.time = time;
            this.available = available;
        }

        public String getTime() { return time; }
        public void setTime(String time) { this.time = time; }
        public boolean isAvailable() { return available; }
        public void setAvailable(boolean available) { this.available = available; }
    }

    public static class AvailabilityResponse {
        private LocalDate date;
        private Long barberId;
        private String barberName;
        private List<AvailabilitySlotDto> slots;

        public AvailabilityResponse() {}
        public AvailabilityResponse(LocalDate date, Long barberId, String barberName, List<AvailabilitySlotDto> slots) {
            this.date = date;
            this.barberId = barberId;
            this.barberName = barberName;
            this.slots = slots;
        }

        public LocalDate getDate() { return date; }
        public void setDate(LocalDate date) { this.date = date; }
        public Long getBarberId() { return barberId; }
        public void setBarberId(Long barberId) { this.barberId = barberId; }
        public String getBarberName() { return barberName; }
        public void setBarberName(String barberName) { this.barberName = barberName; }
        public List<AvailabilitySlotDto> getSlots() { return slots; }
        public void setSlots(List<AvailabilitySlotDto> slots) { this.slots = slots; }
    }

    public static class RescheduleRequest {
        @NotNull(message = "New date is required")
        private LocalDate newDate;

        @NotBlank(message = "New time slot is required")
        private String newTime;

        public RescheduleRequest() {}
        public LocalDate getNewDate() { return newDate; }
        public void setNewDate(LocalDate newDate) { this.newDate = newDate; }
        public String getNewTime() { return newTime; }
        public void setNewTime(String newTime) { this.newTime = newTime; }
    }

    public static class CancelRequest {
        private String reason;
        public CancelRequest() {}
        public String getReason() { return reason; }
        public void setReason(String reason) { this.reason = reason; }
    }
}
