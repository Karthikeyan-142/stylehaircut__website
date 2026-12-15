# StyleCut by Scissors — Full-Stack Haircut & Barbershop System

Website link : (https://stylehaircutwebsite-seven.vercel.app/)

admin email : admin123@gmail.com
pass : admin123

> **Brand:** StyleCut  
> **Shop Name:** Scissors Barbershop  
> **Tagline:** Look Good. Feel Good.  
> **Theme:** Strict Black-and-White Monochrome (`#FFFFFF` background, `#000000` text & accents)  
> **Default Currency:** INR (₹)  
> **Timezone:** Asia/Kolkata  

---

## 1. Project Overview & Architecture

**StyleCut** is a production-oriented, full-stack haircut booking and barbershop management web application built for **Scissors Barbershop**. It allows customers to explore 15 men's hairstyles, view salon services and transparent prices, check real-time barber availability, book appointments, make secure online payments via Razorpay, and receive verified WhatsApp booking confirmations with an official click-to-chat fallback.

Salon administrators can manage the appointment calendar, master barber schedules, catalog pricing, Razorpay payment reconciliation, gateway refunds, and WhatsApp notification delivery logs.

### Layered Architecture

```
[ Frontend Client (HTML5 / CSS3 / Vanilla JS / Fetch API) ]
                          │
                   HTTPS / JSON
                          ▼
[ Controller Layer (Spring Web / REST Endpoints / Validation) ]
                          │
                          ▼
[ Security Layer (Spring Security / JWT / BCrypt / CORS / RBAC) ]
                          │
                          ▼
[ Service Layer (Business Logic / Concurrency / Transactions) ]
       │                                  │
       ▼                                  ▼
[ Integrations Layer ]           [ Repository Layer (Spring Data JPA) ]
  • Razorpay (Order/Verify/Refund)         │
  • WhatsApp Cloud API + Fallback          ▼
                                 [ MySQL Database 8.0 + Flyway ]
```

---

## 2. Directory Structure

```
e:\haircut_website\
├── backend\
│   ├── pom.xml
│   ├── src\
│   │   ├── main\
│   │   │   ├── java\com\stylecut\
│   │   │   │   ├── StyleCutApplication.java
│   │   │   │   ├── config\
│   │   │   │   │   ├── SecurityConfig.java
│   │   │   │   │   └── WebMvcConfig.java
│   │   │   │   ├── controller\
│   │   │   │   │   ├── AuthController.java
│   │   │   │   │   ├── ServiceCatalogController.java
│   │   │   │   │   ├── HairstyleController.java
│   │   │   │   │   ├── BarberController.java
│   │   │   │   │   ├── AvailabilityController.java
│   │   │   │   │   ├── BookingController.java
│   │   │   │   │   ├── CustomerController.java
│   │   │   │   │   ├── PaymentController.java
│   │   │   │   │   ├── AdminController.java
│   │   │   │   │   └── NotificationController.java
│   │   │   │   ├── dto\
│   │   │   │   │   ├── AuthDto.java
│   │   │   │   │   ├── BookingDto.java
│   │   │   │   │   ├── PaymentDto.java
│   │   │   │   │   ├── AdminDto.java
│   │   │   │   │   └── NotificationDto.java
│   │   │   │   ├── entity\
│   │   │   │   │   ├── User.java
│   │   │   │   │   ├── Role.java
│   │   │   │   │   ├── SalonService.java
│   │   │   │   │   ├── Hairstyle.java
│   │   │   │   │   ├── Barber.java
│   │   │   │   │   ├── BarberSchedule.java
│   │   │   │   │   ├── Booking.java
│   │   │   │   │   ├── PaymentTransaction.java
│   │   │   │   │   ├── RefundRecord.java
│   │   │   │   │   ├── NotificationLog.java
│   │   │   │   │   └── WebhookEventRecord.java
│   │   │   │   ├── enums\
│   │   │   │   │   ├── RoleName.java
│   │   │   │   │   ├── BookingStatus.java
│   │   │   │   │   ├── PaymentStatus.java
│   │   │   │   │   ├── RefundStatus.java
│   │   │   │   │   └── NotificationStatus.java
│   │   │   │   ├── exception\
│   │   │   │   │   ├── GlobalExceptionHandler.java
│   │   │   │   │   ├── ResourceNotFoundException.java
│   │   │   │   │   ├── SlotUnavailableException.java
│   │   │   │   │   ├── PaymentVerificationException.java
│   │   │   │   │   └── UnauthorizedAccessException.java
│   │   │   │   ├── integration\
│   │   │   │   │   ├── payment\RazorpayClientService.java
│   │   │   │   │   └── whatsapp\WhatsAppCloudApiClient.java
│   │   │   │   ├── repository\
│   │   │   │   ├── security\
│   │   │   │   │   ├── JwtTokenProvider.java
│   │   │   │   │   ├── JwtAuthenticationFilter.java
│   │   │   │   │   ├── CustomUserDetailsService.java
│   │   │   │   │   └── UserPrincipal.java
│   │   │   │   ├── service\
│   │   │   │   │   ├── AuthService.java
│   │   │   │   │   ├── CatalogService.java
│   │   │   │   │   ├── AvailabilityService.java
│   │   │   │   │   ├── BookingService.java
│   │   │   │   │   ├── PaymentService.java
│   │   │   │   │   ├── AdminService.java
│   │   │   │   │   └── NotificationService.java
│   │   │   │   └── util\
│   │   │   │       ├── BookingReferenceGenerator.java
│   │   │   │       └── HmacUtil.java
│   │   │   └── resources\
│   │   │       ├── application.yml
│   │   │       └── db\migration\
│   │   │           ├── V1__init_schema.sql
│   │   │           └── V2__seed_data.sql
│   │   └── test\
│   │       ├── java\com\stylecut\...
│   │       └── resources\application-test.yml
├── frontend\
│   ├── index.html
│   ├── hairstyles.html
│   ├── services.html
│   ├── barbers.html
│   ├── booking.html
│   ├── my-bookings.html
│   ├── login.html
│   ├── register.html
│   ├── contact.html
│   ├── admin.html
│   ├── css\
│   │   ├── base.css
│   │   ├── components.css
│   │   ├── layout.css
│   │   └── pages.css
│   ├── js\
│   │   ├── api.js
│   │   ├── auth.js
│   │   ├── app.js
│   │   ├── hairstyles.js
│   │   ├── booking.js
│   │   ├── my-bookings.js
│   │   ├── admin.js
│   │   └── contact.js
│   └── assets\
│       ├── icons\scissors.svg
│       └── images\ (15 Hairstyle SVGs + 4 Barber SVGs + Hero Graphic)
├── postman\
│   └── StyleCut_API_Collection.json
├── .env.example
├── mvnw.cmd
├── mvnw
└── README.md
```

---

## 3. Strict Black-and-White Monochrome Design System

In compliance with requirements, the application adheres strictly to pure monochrome aesthetics:
- **Primary Background:** `#FFFFFF` (pure white to emphasize haircut photography)
- **Primary Text:** `#000000` (pure black)
- **Primary Buttons:** Black background with white text (`#000000` / `#FFFFFF`)
- **Secondary Background:** `#F5F5F5` (light gray)
- **Secondary Text:** `#333333` (dark gray)
- **Borders:** `#D9D9D9`
- **Hover Transitions:** Instant black-and-white color inversion
- **Focus Indicators:** Visible black outlines (`outline: 2px solid #000000`)
- **No decorative colors:** No gold, yellow, blue, green, or colorful gradients.

---

## 4. Hairstyles & Services Catalog

### 4.1 All 15 Hairstyles
1. Low Fade
2. Mid Fade
3. High Fade
4. Skin Fade
5. Textured Crop
6. Crew Cut
7. Undercut
8. Modern Quiff
9. Pompadour
10. Buzz Cut
11. Classic Side Part
12. Slick Back
13. Curly Top Fade
14. Taper Fade
15. French Crop

### 4.2 Salon Services (Authoritative Database Pricing)
- **Regular Haircut:** ₹150 (30 mins)
- **Premium Haircut:** ₹250 (45 mins)
- **Haircut and Beard Combo:** ₹350 (60 mins)
- **Beard Trim:** ₹100 (20 mins)
- **Hair Wash and Styling:** ₹150 (30 mins)
- **Hair Coloring:** ₹500 (60 mins)

---

## 5. Prerequisites & Requirements

- **Java JDK:** Java 17, 20, 21, or 25 LTS installed
- **Build Tool:** Apache Maven 3.8+ (A portable Maven wrapper `mvnw.cmd` / `mvnw` is included in the project root)
- **Database:** MySQL 8.0+

---

## 6. MySQL Database Setup

1. Log in to MySQL as root or an administrative user:
   ```bash
   mysql -u root -p
   ```
2. Create the dedicated database:
   ```sql
   CREATE DATABASE stylecut_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```
3. (Optional) Create a dedicated user with privileges:
   ```sql
   CREATE USER 'stylecut_user'@'localhost' IDENTIFIED BY 'StyleCut@Pass2026';
   GRANT ALL PRIVILEGES ON stylecut_db.* TO 'stylecut_user'@'localhost';
   FLUSH PRIVILEGES;
   ```
4. Flyway automatically runs database migrations (`V1__init_schema.sql` and `V2__seed_data.sql`) when the Spring Boot application starts, creating all 12 tables and seeding admin credentials, catalog data, and barbers.

---

## 7. Configuration (.env)

Copy `.env.example` to `.env` or set environment variables:

```bash
# Server Port
SERVER_PORT=8080

# MySQL Database
SPRING_DATASOURCE_URL=jdbc:mysql://localhost:3306/stylecut_db?useSSL=false&serverTimezone=Asia/Kolkata&allowPublicKeyRetrieval=true&createDatabaseIfNotExist=true
SPRING_DATASOURCE_USERNAME=root
SPRING_DATASOURCE_PASSWORD=root

# JWT Authentication Secret
JWT_SECRET=404E635266556A586E3272357538782F413F4428472B4B6250645367566B5970

# Razorpay Credentials (from https://dashboard.razorpay.com)
RAZORPAY_KEY_ID=rzp_test_YourTestKeyIdHere
RAZORPAY_KEY_SECRET=YourTestKeySecretHere
RAZORPAY_WEBHOOK_SECRET=YourWebhookSecretHere

# WhatsApp Business Cloud API Credentials (from https://developers.facebook.com)
WHATSAPP_API_TOKEN=EAAB...your_system_user_token
WHATSAPP_PHONE_NUMBER_ID=109876543210987
SALON_OWNER_WHATSAPP=+919876543210
```

---

## 8. Build & Execution Commands

### 8.1 Run Automated Tests
```powershell
# In Windows PowerShell:
.\mvnw.cmd test -f backend\pom.xml
```
*Executes all 15 unit and integration tests against the isolated H2 test profile.*

### 8.2 Build Production Package
```powershell
.\mvnw.cmd clean package -DskipTests -f backend\pom.xml
```

### 8.3 Start Backend & Frontend Application
```powershell
.\mvnw.cmd spring-boot:run -f backend\pom.xml
```
*The Spring Boot server starts on `http://localhost:8080`. `WebMvcConfig` automatically serves the frontend static directory (`index.html`, `hairstyles.html`, `services.html`, `barbers.html`, `booking.html`, `admin.html`) directly at `http://localhost:8080`!*

---

## 9. Default Demo Logins

| Role | Email | Password |
|---|---|---|
| **Admin** | `admin@scissorsbarbers.in` | `Password@123` |
| **Customer** | `client@example.com` | `Password@123` |

---

## 10. Razorpay & WhatsApp Setup Instructions

### 10.1 Razorpay Test Mode Setup
1. Sign up at [dashboard.razorpay.com](https://dashboard.razorpay.com).
2. Switch to **Test Mode** (toggle on top bar).
3. Navigate to **Settings** &rarr; **API Keys** &rarr; **Generate Key**.
4. Copy `Key Id` and `Key Secret` into `.env` (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`).
5. Under **Settings** &rarr; **Webhooks**, add endpoint:
   `https://<your-public-domain>/api/payments/webhook`
   Select events: `payment.captured`, `payment.failed`, `refund.processed`.
   Copy the secret to `RAZORPAY_WEBHOOK_SECRET`.

### 10.2 WhatsApp Cloud API Setup & Fallback
1. Register on [Meta for Developers](https://developers.facebook.com) and create a **Business App**.
2. Add the **WhatsApp** product.
3. In **API Setup**, retrieve your temporary or permanent System User Token and Phone Number ID.
4. Set `WHATSAPP_API_TOKEN` and `WHATSAPP_PHONE_NUMBER_ID` in your configuration.
5. **Click-to-Chat Fallback:** If API credentials are not yet configured or an external network failure occurs, StyleCut automatically renders a verified click-to-chat WhatsApp button (`https://wa.me/919876543210?text=...`) containing the exact prefilled booking reference, schedule, and verified payment summary.

---

## 11. Production Security Checklist

- [x] Passwords hashed with BCrypt (strength 10).
- [x] Stateless JWT tokens signed with HMAC-SHA256.
- [x] Strict Role-Based Access Control (`ROLE_CUSTOMER`, `ROLE_ADMIN`).
- [x] Server-side price authority (prices read from MySQL, never trusted from frontend).
- [x] Concurrency protection on booking slots to prevent double-booking.
- [x] Razorpay HMAC-SHA256 signature verification before marking payments as `PAID`.
- [x] Webhook idempotency via `webhook_events` tracking table.
- [x] Click-to-chat fallback for manual WhatsApp verification.
- [x] Sensitive tokens and secrets loaded via environment variables, not hardcoded.
- [x] Centralized `@ControllerAdvice` prevents stack trace leakage.


<!-- if run this site:
         cd e:\haircut_website
Get-NetTCPConnection -LocalPort 8085 -ErrorAction SilentlyContinue | Where-Object { $_.OwningProcess -gt 4 } | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }
.\mvnw.cmd -f backend\pom.xml spring-boot:run 


[http://localhost:8085/index.html] -->
