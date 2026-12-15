package com.jobauto.enums;

public enum JobPortal {
    NAUKRI("Naukri"),
    LINKEDIN("LinkedIn"),
    INDEED("Indeed"),
    FOUNDIT("Foundit"),
    COMPANY_CAREER("Company Career"),
    LOCAL_SANDBOX("Local Portal"),
    OTHER("Other");

    private final String displayName;

    JobPortal(String displayName) {
        this.displayName = displayName;
    }

    public String getDisplayName() {
        return displayName;
    }
}
