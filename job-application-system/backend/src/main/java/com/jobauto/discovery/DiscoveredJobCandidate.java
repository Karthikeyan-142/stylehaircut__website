package com.jobauto.discovery;

import com.jobauto.enums.JobPortal;

public record DiscoveredJobCandidate(
        JobPortal portal,
        String externalJobId,
        String companyName,
        String jobTitle,
        String jobLocation,
        String jobUrl,
        String description,
        String requiredSkills,
        Double minExperienceYears,
        Double maxExperienceYears,
        String educationRequirement,
        String graduationYearRequirement,
        boolean requiresPayment
) {}
