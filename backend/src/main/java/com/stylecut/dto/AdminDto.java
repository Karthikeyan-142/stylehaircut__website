package com.stylecut.dto;

public class AdminDto {

    public static class AdminDashboardStatsDto {
        private long totalBookings;
        private long todayAppointments;
        private long upcomingAppointments;
        private long completedAppointments;
        private long cancelledAppointments;
        private long totalRevenue;
        private long dailyRevenue;
        private long weeklyRevenue;
        private long monthlyRevenue;
        private long yearlyRevenue;
        private long dailyProfit;
        private long weeklyProfit;
        private long monthlyProfit;
        private long yearlyProfit;
        private long pendingPayments;
        private long failedPayments;
        private long totalRefunds;
        private long notificationsSent;

        public AdminDashboardStatsDto() {}

        public long getTotalBookings() { return totalBookings; }
        public void setTotalBookings(long totalBookings) { this.totalBookings = totalBookings; }
        public long getTodayAppointments() { return todayAppointments; }
        public void setTodayAppointments(long todayAppointments) { this.todayAppointments = todayAppointments; }
        public long getUpcomingAppointments() { return upcomingAppointments; }
        public void setUpcomingAppointments(long upcomingAppointments) { this.upcomingAppointments = upcomingAppointments; }
        public long getCompletedAppointments() { return completedAppointments; }
        public void setCompletedAppointments(long completedAppointments) { this.completedAppointments = completedAppointments; }
        public long getCancelledAppointments() { return cancelledAppointments; }
        public void setCancelledAppointments(long cancelledAppointments) { this.cancelledAppointments = cancelledAppointments; }
        public long getTotalRevenue() { return totalRevenue; }
        public void setTotalRevenue(long totalRevenue) { this.totalRevenue = totalRevenue; }
        public long getDailyRevenue() { return dailyRevenue; }
        public void setDailyRevenue(long dailyRevenue) { this.dailyRevenue = dailyRevenue; }
        public long getWeeklyRevenue() { return weeklyRevenue; }
        public void setWeeklyRevenue(long weeklyRevenue) { this.weeklyRevenue = weeklyRevenue; }
        public long getMonthlyRevenue() { return monthlyRevenue; }
        public void setMonthlyRevenue(long monthlyRevenue) { this.monthlyRevenue = monthlyRevenue; }
        public long getYearlyRevenue() { return yearlyRevenue; }
        public void setYearlyRevenue(long yearlyRevenue) { this.yearlyRevenue = yearlyRevenue; }
        public long getDailyProfit() { return dailyProfit; }
        public void setDailyProfit(long dailyProfit) { this.dailyProfit = dailyProfit; }
        public long getWeeklyProfit() { return weeklyProfit; }
        public void setWeeklyProfit(long weeklyProfit) { this.weeklyProfit = weeklyProfit; }
        public long getMonthlyProfit() { return monthlyProfit; }
        public void setMonthlyProfit(long monthlyProfit) { this.monthlyProfit = monthlyProfit; }
        public long getYearlyProfit() { return yearlyProfit; }
        public void setYearlyProfit(long yearlyProfit) { this.yearlyProfit = yearlyProfit; }
        public long getPendingPayments() { return pendingPayments; }
        public void setPendingPayments(long pendingPayments) { this.pendingPayments = pendingPayments; }
        public long getFailedPayments() { return failedPayments; }
        public void setFailedPayments(long failedPayments) { this.failedPayments = failedPayments; }
        public long getTotalRefunds() { return totalRefunds; }
        public void setTotalRefunds(long totalRefunds) { this.totalRefunds = totalRefunds; }
        public long getNotificationsSent() { return notificationsSent; }
        public void setNotificationsSent(long notificationsSent) { this.notificationsSent = notificationsSent; }
    }

    public static class ServiceUpdateDto {
        private String name;
        private String description;
        private Integer price;
        private Integer durationMinutes;
        private Boolean active;

        public ServiceUpdateDto() {}
        public String getName() { return name; }
        public void setName(String name) { this.name = name; }
        public String getDescription() { return description; }
        public void setDescription(String description) { this.description = description; }
        public Integer getPrice() { return price; }
        public void setPrice(Integer price) { this.price = price; }
        public Integer getDurationMinutes() { return durationMinutes; }
        public void setDurationMinutes(Integer durationMinutes) { this.durationMinutes = durationMinutes; }
        public Boolean getActive() { return active; }
        public void setActive(Boolean active) { this.active = active; }
    }

    public static class HairstyleUpdateDto {
        private String name;
        private String category;
        private String description;
        private String suitableFor;
        private String imageUrl;
        private Boolean active;

        public HairstyleUpdateDto() {}
        public String getName() { return name; }
        public void setName(String name) { this.name = name; }
        public String getCategory() { return category; }
        public void setCategory(String category) { this.category = category; }
        public String getDescription() { return description; }
        public void setDescription(String description) { this.description = description; }
        public String getSuitableFor() { return suitableFor; }
        public void setSuitableFor(String suitableFor) { this.suitableFor = suitableFor; }
        public String getImageUrl() { return imageUrl; }
        public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }
        public Boolean getActive() { return active; }
        public void setActive(Boolean active) { this.active = active; }
    }

    public static class BarberUpdateDto {
        private String name;
        private Integer experienceYears;
        private String specialties;
        private String workingHours;
        private String imageUrl;
        private Boolean active;

        public BarberUpdateDto() {}
        public String getName() { return name; }
        public void setName(String name) { this.name = name; }
        public Integer getExperienceYears() { return experienceYears; }
        public void setExperienceYears(Integer experienceYears) { this.experienceYears = experienceYears; }
        public String getSpecialties() { return specialties; }
        public void setSpecialties(String specialties) { this.specialties = specialties; }
        public String getWorkingHours() { return workingHours; }
        public void setWorkingHours(String workingHours) { this.workingHours = workingHours; }
        public String getImageUrl() { return imageUrl; }
        public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }
        public Boolean getActive() { return active; }
        public void setActive(Boolean active) { this.active = active; }
    }

    public static class BarberCreateDto {
        private String name;
        private Integer experienceYears;
        private String specialties;
        private String workingHours;
        private String imageUrl;
        private Boolean active;

        public BarberCreateDto() {}
        public String getName() { return name; }
        public void setName(String name) { this.name = name; }
        public Integer getExperienceYears() { return experienceYears; }
        public void setExperienceYears(Integer experienceYears) { this.experienceYears = experienceYears; }
        public String getSpecialties() { return specialties; }
        public void setSpecialties(String specialties) { this.specialties = specialties; }
        public String getWorkingHours() { return workingHours; }
        public void setWorkingHours(String workingHours) { this.workingHours = workingHours; }
        public String getImageUrl() { return imageUrl; }
        public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }
        public Boolean getActive() { return active; }
        public void setActive(Boolean active) { this.active = active; }
    }

    public static class BookingStatusUpdateDto {
        private String status;
        public BookingStatusUpdateDto() {}
        public String getStatus() { return status; }
        public void setStatus(String status) { this.status = status; }
    }

    public static class BookingPaymentUpdateDto {
        private String paymentStatus;
        public BookingPaymentUpdateDto() {}
        public String getPaymentStatus() { return paymentStatus; }
        public void setPaymentStatus(String paymentStatus) { this.paymentStatus = paymentStatus; }
    }
}
