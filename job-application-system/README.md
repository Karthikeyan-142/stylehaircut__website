# JobPilot AI — Automated Job Application System

A complete full-stack **Automated Job Application System** built with **Java 20, Spring Boot 3.3.4, Spring Data JPA, MySQL 8.0, Apache PDFBox, Selenium WebDriver, and HTML/CSS/JavaScript**.

## Architecture & Key Safeguards

1. **Resume Upload & Analysis (`Apache PDFBox`)**
   - Upload your original resume PDF (`POST /api/resume/upload`).
   - Extracts Full Name, Email, Mobile Number, City, Education, Specialization, College Name, Graduation Year, Technical Skills, Certifications, Projects, and Experience strictly from the PDF text without inventing qualifications.
   - Side-by-side audit view & verification endpoint (`PUT /api/resume/verify`).
   - Preserves the original PDF file on disk for Selenium uploads.

2. **Pluggable Multi-Portal Job Discovery (`com.jobauto.discovery`)**
   - Dedicated layout adapters for **Naukri**, **LinkedIn**, **Indeed**, **Foundit**, **Company Career Pages** (Schema.org `JobPosting` JSON-LD / HTML), **Official Adzuna India API**, and a built-in **Local Sandbox Portal** (`/mock-portal.html`) for end-to-end local testing.
   - Uses your own authenticated Chrome browser session (`chromeUserDataDir` + `chromeProfileName`).

3. **Strict Fresher Job Filtering (`JobFilterService`)**
   - Accepts entry-level / 0–1 years / B.Tech & B.E / 2026 graduates with Java, SQL, OOPs, Python, or Spring Boot relevance.
   - Automatically excludes senior roles, >1 year mandatory experience, non-IT roles, payment-required postings, suspicious scam postings, and duplicate listings (`DUPLICATE_JOBS_PREVENTED`).

4. **Transparent Resume Matching (`ResumeMatchingService`)**
   - Weighted 0–100% match score across Technical Skills (45%), Education & Branch (15%), Graduation Year (15%), Experience Eligibility (15%), and Projects/Role Alignment (10%).

5. **Selenium WebDriver Automation with Mandatory Human Approval Gate**
   - Fills verified fields, uploads your original PDF resume, captures a pre-submission review screenshot, and **ALWAYS pauses at `AWAITING_APPROVAL` before final submission**.
   - `SecurityGateDetector` halts immediately (`PAUSED_SECURITY_GATE` / `AWAITING_USER_LOGIN`) if any CAPTCHA, OTP, or login screen appears — never bypassing security controls.
   - Only marks `SUBMITTED` after explicit user approval (`POST /api/applications/{id}/approve-submit`) AND verified portal confirmation.

6. **Daily Scheduler & Security**
   - Configurable daily cron scheduler (`AutomationScheduler`) for discovery, matching, preparation, and approval notifications.
   - Duplicate application prevention (`dedup_signature` unique constraint on normalized company + job title).
   - JWT authentication for the dashboard and AES-256-GCM encryption (`EncryptionService`) for stored portal hints.

---

## How to Run Locally

### Prerequisites
- **Java 20** (e.g., `C:\Program Files\Java\jdk-20`)
- **Apache Maven** (bundled in `../tools/apache-maven-3.9.9`)
- **MySQL 8.0** (or use the zero-config `local` H2 MySQL-mode profile)
- **Google Chrome** installed for Selenium WebDriver

### Option A: Run with MySQL 8.0 (Production / Default Profile)
1. Start MySQL 8.0 on `localhost:3306` and verify credentials (default `root` / `root`, or set `SPRING_DATASOURCE_USERNAME` and `SPRING_DATASOURCE_PASSWORD` environment variables).
2. Flyway (`V1__init_schema.sql`) automatically creates tables inside `job_app_db`.
3. Run from `job-application-system\backend`:
   ```powershell
   $env:JAVA_HOME="C:\Program Files\Java\jdk-20"
   ..\..\tools\apache-maven-3.9.9\bin\mvn.cmd spring-boot:run
   ```

### Option B: Run Immediately with Zero DB Setup (`local` H2 MySQL-Mode Profile)
```powershell
$env:JAVA_HOME="C:\Program Files\Java\jdk-20"
cd e:\haircut_website\job-application-system\backend
..\..\tools\apache-maven-3.9.9\bin\mvn.cmd spring-boot:run "-Dspring-boot.run.profiles=local"
```

### Open the Dashboard
1. Visit **http://localhost:8086** in your browser.
2. Create your local account (first-time setup).
3. Go to **Resume & Profile**, upload your PDF resume, review the extracted fields, fill Gender/Locality if needed, and click **Verify & Save Profile**.
4. Go to **Job Discovery & Match** -> click **Discover Jobs Now** (or import a company URL).
5. Click **Prepare Form** on an eligible match -> Selenium opens the portal, fills all fields, uploads your PDF, captures a screenshot, and pauses at **Awaiting Approval**.
6. Go to **Applications & Approvals** -> click **Review** -> inspect fields & screenshot -> click **Approve & Submit Application**.

### Run Automated Tests
```powershell
$env:JAVA_HOME="C:\Program Files\Java\jdk-20"
cd e:\haircut_website\job-application-system\backend
..\..\tools\apache-maven-3.9.9\bin\mvn.cmd test
```
