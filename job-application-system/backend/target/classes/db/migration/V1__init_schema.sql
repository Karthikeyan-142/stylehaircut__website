-- Flyway V1 Schema for Automated Job Application System (MySQL 8.0)

CREATE TABLE IF NOT EXISTS users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(180) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(40) NOT NULL DEFAULT 'ROLE_USER',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS resume_profiles (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(150),
    email VARCHAR(180),
    mobile_number VARCHAR(30),
    country_code VARCHAR(10) DEFAULT '+91',
    gender VARCHAR(30),
    current_city VARCHAR(100),
    current_locality VARCHAR(150),
    education VARCHAR(200),
    specialization VARCHAR(200),
    college_name VARCHAR(250),
    graduation_year INT,
    experience_label VARCHAR(80),
    experience_years DOUBLE DEFAULT 0.0,
    technical_skills TEXT,
    certifications TEXT,
    projects TEXT,
    experience_details TEXT,
    preferred_roles TEXT,
    preferred_locations TEXT,
    original_file_name VARCHAR(255),
    stored_file_path VARCHAR(500),
    raw_extracted_text LONGTEXT,
    verified BOOLEAN NOT NULL DEFAULT FALSE,
    verified_at TIMESTAMP NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS portal_session_configs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    portal VARCHAR(40) NOT NULL UNIQUE,
    enabled BOOLEAN NOT NULL DEFAULT TRUE,
    use_authenticated_browser_session BOOLEAN NOT NULL DEFAULT TRUE,
    chrome_user_data_dir VARCHAR(500),
    chrome_profile_name VARCHAR(100) DEFAULT 'Default',
    encrypted_username TEXT,
    encrypted_notes TEXT,
    last_verified_at TIMESTAMP NULL,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS job_listings (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    portal VARCHAR(40) NOT NULL,
    external_job_id VARCHAR(180),
    dedup_key VARCHAR(255) NOT NULL UNIQUE,
    company_name VARCHAR(200) NOT NULL,
    job_title VARCHAR(250) NOT NULL,
    job_location VARCHAR(200) NOT NULL,
    job_url VARCHAR(700) NOT NULL,
    description LONGTEXT,
    required_skills TEXT,
    min_experience_years DOUBLE,
    max_experience_years DOUBLE,
    education_requirement VARCHAR(255),
    graduation_year_requirement VARCHAR(100),
    requires_payment BOOLEAN NOT NULL DEFAULT FALSE,
    suspicious BOOLEAN NOT NULL DEFAULT FALSE,
    eligible BOOLEAN NOT NULL DEFAULT FALSE,
    filter_status VARCHAR(40) NOT NULL DEFAULT 'ELIGIBLE',
    rejection_reason TEXT,
    match_percentage DOUBLE NOT NULL DEFAULT 0.0,
    matched_skills TEXT,
    missing_skills TEXT,
    match_breakdown_json TEXT,
    discovered_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_job_portal (portal),
    INDEX idx_job_filter_status (filter_status),
    INDEX idx_job_match (match_percentage)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS job_applications (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    job_listing_id BIGINT NOT NULL UNIQUE,
    dedup_signature VARCHAR(255) NOT NULL UNIQUE,
    company_name VARCHAR(200) NOT NULL,
    job_title VARCHAR(250) NOT NULL,
    job_location VARCHAR(200) NOT NULL,
    job_url VARCHAR(700) NOT NULL,
    portal VARCHAR(40) NOT NULL,
    match_percentage DOUBLE NOT NULL DEFAULT 0.0,
    status VARCHAR(40) NOT NULL DEFAULT 'PENDING',
    approved_by_user BOOLEAN NOT NULL DEFAULT FALSE,
    approved_at TIMESTAMP NULL,
    portal_confirmed BOOLEAN NOT NULL DEFAULT FALSE,
    portal_confirmation_text TEXT,
    prepared_payload_json LONGTEXT,
    pre_submit_screenshot_path VARCHAR(500),
    step_logs_json LONGTEXT,
    error_message TEXT,
    application_date DATE,
    submitted_at TIMESTAMP NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_app_job_listing FOREIGN KEY (job_listing_id) REFERENCES job_listings(id) ON DELETE CASCADE,
    INDEX idx_app_status (status),
    INDEX idx_app_company_title (company_name, job_title)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS automation_schedule_configs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    enabled BOOLEAN NOT NULL DEFAULT FALSE,
    daily_run_time VARCHAR(10) NOT NULL DEFAULT '09:00',
    cron_expression VARCHAR(60) NOT NULL DEFAULT '0 0 9 * * *',
    auto_job_discovery BOOLEAN NOT NULL DEFAULT TRUE,
    auto_resume_matching BOOLEAN NOT NULL DEFAULT TRUE,
    auto_form_preparation BOOLEAN NOT NULL DEFAULT TRUE,
    approval_notifications_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    max_applications_per_run INT NOT NULL DEFAULT 10,
    min_match_threshold DOUBLE NOT NULL DEFAULT 55.0,
    last_run_at TIMESTAMP NULL,
    next_run_at TIMESTAMP NULL,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS automation_run_logs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    trigger_type VARCHAR(30) NOT NULL,
    status VARCHAR(30) NOT NULL,
    jobs_discovered INT NOT NULL DEFAULT 0,
    eligible_jobs INT NOT NULL DEFAULT 0,
    duplicates_prevented INT NOT NULL DEFAULT 0,
    jobs_matched INT NOT NULL DEFAULT 0,
    applications_prepared INT NOT NULL DEFAULT 0,
    notifications_created INT NOT NULL DEFAULT 0,
    summary_message TEXT,
    started_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    finished_at TIMESTAMP NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS notification_events (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    type VARCHAR(40) NOT NULL,
    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    application_id BIGINT NULL,
    read_flag BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_notif_read (read_flag)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS system_counters (
    counter_key VARCHAR(80) PRIMARY KEY,
    counter_value BIGINT NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

INSERT IGNORE INTO system_counters (counter_key, counter_value) VALUES ('DUPLICATE_JOBS_PREVENTED', 0);
INSERT IGNORE INTO automation_schedule_configs (id, enabled, daily_run_time, cron_expression, auto_job_discovery, auto_resume_matching, auto_form_preparation, approval_notifications_enabled, max_applications_per_run, min_match_threshold)
VALUES (1, FALSE, '09:00', '0 0 9 * * *', TRUE, TRUE, TRUE, TRUE, 10, 55.0);
