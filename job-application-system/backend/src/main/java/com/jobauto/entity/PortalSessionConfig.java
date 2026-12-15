package com.jobauto.entity;

import com.jobauto.enums.JobPortal;
import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "portal_session_configs")
public class PortalSessionConfig {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, unique = true, length = 40)
    private JobPortal portal;

    @Column(nullable = false)
    private boolean enabled = true;

    @Column(name = "use_authenticated_browser_session", nullable = false)
    private boolean useAuthenticatedBrowserSession = true;

    @Column(name = "chrome_user_data_dir", length = 500)
    private String chromeUserDataDir;

    @Column(name = "chrome_profile_name", length = 100)
    private String chromeProfileName = "Default";

    @Column(name = "encrypted_username", columnDefinition = "TEXT")
    private String encryptedUsername;

    @Column(name = "encrypted_notes", columnDefinition = "TEXT")
    private String encryptedNotes;

    @Column(name = "last_verified_at")
    private Instant lastVerifiedAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    @PreUpdate
    protected void onSave() {
        updatedAt = Instant.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public JobPortal getPortal() { return portal; }
    public void setPortal(JobPortal portal) { this.portal = portal; }
    public boolean isEnabled() { return enabled; }
    public void setEnabled(boolean enabled) { this.enabled = enabled; }
    public boolean isUseAuthenticatedBrowserSession() { return useAuthenticatedBrowserSession; }
    public void setUseAuthenticatedBrowserSession(boolean useAuthenticatedBrowserSession) { this.useAuthenticatedBrowserSession = useAuthenticatedBrowserSession; }
    public String getChromeUserDataDir() { return chromeUserDataDir; }
    public void setChromeUserDataDir(String chromeUserDataDir) { this.chromeUserDataDir = chromeUserDataDir; }
    public String getChromeProfileName() { return chromeProfileName; }
    public void setChromeProfileName(String chromeProfileName) { this.chromeProfileName = chromeProfileName; }
    public String getEncryptedUsername() { return encryptedUsername; }
    public void setEncryptedUsername(String encryptedUsername) { this.encryptedUsername = encryptedUsername; }
    public String getEncryptedNotes() { return encryptedNotes; }
    public void setEncryptedNotes(String encryptedNotes) { this.encryptedNotes = encryptedNotes; }
    public Instant getLastVerifiedAt() { return lastVerifiedAt; }
    public void setLastVerifiedAt(Instant lastVerifiedAt) { this.lastVerifiedAt = lastVerifiedAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
