package com.jobauto.discovery;

import com.jobauto.enums.JobPortal;

import java.util.List;

public interface JobPortalAdapter {
    JobPortal getPortal();
    boolean isEnabled();
    List<DiscoveredJobCandidate> discoverJobs(List<String> roles, List<String> locations);
}
