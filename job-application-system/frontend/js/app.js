let authRegisterMode = false;
let currentJobsFilter = "ALL";
let currentAppStatusFilter = "";
let cachedApplications = [];

const TAB_META = {
  overview: ["Dashboard Overview", "Track discovered fresher Java jobs, resume match scores, and pending approvals."],
  resume: ["Resume Upload & Verification", "Upload your PDF resume once, review extracted data, and verify accuracy."],
  jobs: ["Job Discovery & Matching", "Discover eligible fresher roles, inspect exclusions, and review match breakdowns."],
  applications: ["Applications & Approvals", "Inspect Selenium pre-submit reviews and approve or reject before final submission."],
  schedule: ["Automation Schedule & Portals", "Configure daily discovery schedule and authenticated Chrome browser profiles."]
};

function showToast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 3800);
}

function switchTab(tabName) {
  document.querySelectorAll(".nav-btn").forEach(b => b.classList.toggle("active", b.dataset.tab === tabName));
  document.querySelectorAll(".tab-panel").forEach(p => p.classList.toggle("active", p.id === `tab-${tabName}`));
  const [title, sub] = TAB_META[tabName] || TAB_META.overview;
  document.getElementById("pageTitle").textContent = title;
  document.getElementById("pageSubtitle").textContent = sub;
}

function isHeadless() {
  return document.getElementById("headlessToggle").checked;
}

function escapeHtml(str) {
  if (str === null || str === undefined) return "";
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function statusPill(status) {
  const map = {
    SUBMITTED: "pill-success",
    AWAITING_APPROVAL: "pill-warning",
    PREPARED: "pill-info",
    IN_PROGRESS: "pill-info",
    PENDING: "pill-muted",
    PAUSED_SECURITY_GATE: "pill-danger",
    AWAITING_USER_LOGIN: "pill-warning",
    SUBMISSION_UNCONFIRMED: "pill-warning",
    REJECTED: "pill-danger",
    FAILED: "pill-danger"
  };
  return `<span class="pill ${map[status] || "pill-muted"}">${escapeHtml(status)}</span>`;
}

async function ensureAuth() {
  if (ApiClient.getToken()) {
    const user = ApiClient.getUser();
    document.getElementById("userDisplayName").textContent = user?.fullName || user?.email || "Authenticated";
    document.getElementById("authModal").classList.remove("open");
    return true;
  }
  const setup = await ApiClient.request("/api/auth/setup-status");
  authRegisterMode = !setup.hasUsers;
  renderAuthMode();
  document.getElementById("authModal").classList.add("open");
  return false;
}

function renderAuthMode() {
  document.getElementById("authTitle").textContent = authRegisterMode ? "Create Local Account" : "Sign In to JobPilot AI";
  document.getElementById("authNameGroup").style.display = authRegisterMode ? "flex" : "none";
  document.getElementById("authSubmitBtn").textContent = authRegisterMode ? "Create Account & Continue" : "Sign In";
  document.getElementById("toggleAuthModeBtn").textContent = authRegisterMode
    ? "Already have an account? Sign In"
    : "Need an account? Create Local Account";
  document.getElementById("authError").style.display = "none";
}

async function loadAllData() {
  const authed = await ensureAuth();
  if (!authed) return;
  await Promise.allSettled([
    loadDashboardSummary(),
    loadResumeProfile(),
    loadJobs(),
    loadApplications(),
    loadScheduleConfig(),
    loadPortalConfigs()
  ]);
}

async function loadDashboardSummary() {
  const s = await ApiClient.request("/api/dashboard/summary");
  document.getElementById("kpiTotalJobs").textContent = s.totalJobsDiscovered;
  document.getElementById("kpiEligibleJobs").textContent = s.eligibleJobs;
  document.getElementById("kpiMatchedJobs").textContent = s.jobsMatched;
  document.getElementById("kpiPreparedApps").textContent = s.applicationsPrepared;
  document.getElementById("kpiSubmittedApps").textContent = s.applicationsSubmitted;
  document.getElementById("kpiPendingApps").textContent = s.applicationsPending;
  document.getElementById("kpiRejectedApps").textContent = s.rejectedApplications;
  document.getElementById("kpiFilteredSub").textContent = `${s.filteredOutJobs} filtered-out jobs`;
  document.getElementById("kpiDuplicatesPrevented").textContent = s.duplicateJobsPrevented;

  document.getElementById("navJobsBadge").textContent = s.eligibleJobs;
  document.getElementById("navApprovalBadge").textContent = s.applicationsPrepared;
  document.getElementById("navResumeBadge").textContent = s.resumeVerified ? "OK" : "!";

  const banner = document.getElementById("approvalAlertBanner");
  if (s.applicationsPrepared > 0) {
    banner.style.display = "flex";
    document.getElementById("approvalAlertText").textContent =
      `${s.applicationsPrepared} prepared job application(s) are paused before submission and awaiting your approval.`;
  } else {
    banner.style.display = "none";
  }

  const notifsEl = document.getElementById("notificationsList");
  if (!s.notifications || s.notifications.length === 0) {
    notifsEl.innerHTML = `<p style="color:var(--text-muted);font-size:13px;">No notifications yet.</p>`;
  } else {
    notifsEl.innerHTML = s.notifications.slice(0, 8).map(n => `
      <div class="alert-banner ${n.type === 'SECURITY_GATE' || n.type === 'ERROR' ? 'alert-danger' : n.type === 'SUBMISSION_CONFIRMED' ? 'alert-success' : 'alert-info'}">
        <div>
          <strong>${escapeHtml(n.title)}</strong>
          <div style="font-size:12px;margin-top:2px;">${escapeHtml(n.message)}</div>
        </div>
        ${n.read ? '' : '<span class="pill pill-warning">New</span>'}
      </div>
    `).join("");
  }

  const runsEl = document.getElementById("runLogsBody");
  if (!s.recentRuns || s.recentRuns.length === 0) {
    runsEl.innerHTML = `<tr><td colspan="5" style="color:var(--text-muted);">No automation runs yet.</td></tr>`;
  } else {
    runsEl.innerHTML = s.recentRuns.map(r => `
      <tr>
        <td>${escapeHtml(r.triggerType)}</td>
        <td>${statusPill(r.status)}</td>
        <td>${r.jobsDiscovered} (${r.eligibleJobs} eligible)</td>
        <td>${r.applicationsPrepared}</td>
        <td>${escapeHtml(r.summaryMessage)}</td>
      </tr>
    `).join("");
  }
}

async function loadResumeProfile() {
  try {
    const p = await ApiClient.request("/api/resume/current");
    populateResumeForm(p);
  } catch {
    document.getElementById("resumeVerifiedPill").textContent = "Not Uploaded";
    document.getElementById("resumeVerifiedPill").className = "pill pill-muted";
  }
}

function populateResumeForm(p) {
  const pill = document.getElementById("resumeVerifiedPill");
  pill.textContent = p.verified ? "Verified" : "Needs Verification";
  pill.className = p.verified ? "pill pill-success" : "pill pill-warning";

  document.getElementById("storedResumeMeta").textContent =
    p.hasResumePdf ? `${p.originalFileName} (Stored securely on disk for Selenium upload)` : "PDF missing";
  document.getElementById("rawPdfTextPreview").textContent = p.rawExtractedText || "";

  document.getElementById("profFullName").value = p.fullName || "";
  document.getElementById("profEmail").value = p.email || "";
  document.getElementById("profCountryCode").value = p.countryCode || "+91";
  document.getElementById("profMobile").value = p.mobileNumber || "";
  document.getElementById("profGender").value = p.gender || "";
  document.getElementById("profCity").value = p.currentCity || "";
  document.getElementById("profLocality").value = p.currentLocality || "";
  document.getElementById("profEducation").value = p.education || "";
  document.getElementById("profSpecialization").value = p.specialization || "";
  document.getElementById("profCollege").value = p.collegeName || "";
  document.getElementById("profGradYear").value = p.graduationYear || "";
  document.getElementById("profExpLabel").value = p.experienceLabel || "Fresher";
  document.getElementById("profExpYears").value = p.experienceYears ?? 0;
  document.getElementById("profSkills").value = p.technicalSkills || "";
  document.getElementById("profCertifications").value = p.certifications || "";
  document.getElementById("profProjects").value = p.projects || "";
  document.getElementById("profPreferredRoles").value = p.preferredRoles || "";
  document.getElementById("profPreferredLocations").value = p.preferredLocations || "";
}

async function loadJobs() {
  const qs = currentJobsFilter !== "ALL" ? `?status=${currentJobsFilter}` : "";
  const jobs = await ApiClient.request(`/api/jobs${qs}`);
  const tbody = document.getElementById("jobsTableBody");
  if (!jobs.length) {
    tbody.innerHTML = `<tr><td colspan="7" style="color:var(--text-muted);">No jobs found for this filter.</td></tr>`;
    return;
  }

  tbody.innerHTML = jobs.map(j => `
    <tr>
      <td><span class="pill pill-info">${escapeHtml(j.portalDisplayName)}</span></td>
      <td>
        <strong>${escapeHtml(j.jobTitle)}</strong>
        <div style="font-size:12px;color:var(--text-secondary);">${escapeHtml(j.companyName)}</div>
        <a href="${escapeHtml(j.jobUrl)}" target="_blank" style="font-size:11px;color:var(--accent);">Open Job Link</a>
      </td>
      <td>${escapeHtml(j.jobLocation)}</td>
      <td>
        ${j.eligible
          ? '<span class="pill pill-success">Eligible</span>'
          : `<span class="pill pill-danger">Excluded</span><div style="font-size:11px;color:var(--danger);margin-top:4px;">${escapeHtml(j.rejectionReason)}</div>`}
      </td>
      <td><strong>${j.matchPercentage}%</strong></td>
      <td>
        <div class="skill-tags">
          ${(j.matchedSkills || []).map(s => `<span class="skill-tag">${escapeHtml(s)}</span>`).join("")}
          ${(j.missingSkills || []).map(s => `<span class="skill-tag missing">-${escapeHtml(s)}</span>`).join("")}
        </div>
      </td>
      <td>
        ${j.eligible
          ? (j.applicationExists
              ? '<span class="pill pill-muted">Prepared</span>'
              : `<button class="btn btn-accent btn-sm" onclick="prepareApplication(${j.id})">Prepare Form</button>`)
          : '<span style="color:var(--text-muted);font-size:12px;">Blocked</span>'}
      </td>
    </tr>
  `).join("");
}

async function loadApplications() {
  const qs = currentAppStatusFilter ? `?status=${currentAppStatusFilter}` : "";
  const apps = await ApiClient.request(`/api/applications${qs}`);
  cachedApplications = apps;
  const tbody = document.getElementById("applicationsTableBody");
  if (!apps.length) {
    tbody.innerHTML = `<tr><td colspan="8" style="color:var(--text-muted);">No applications match this filter.</td></tr>`;
    return;
  }

  tbody.innerHTML = apps.map(a => `
    <tr>
      <td><strong>${escapeHtml(a.companyName)}</strong><div style="font-size:11px;color:var(--text-muted);">${escapeHtml(a.portalDisplayName)}</div></td>
      <td>
        <div>${escapeHtml(a.jobTitle)}</div>
        <a href="${escapeHtml(a.jobUrl)}" target="_blank" style="font-size:11px;color:var(--accent);">Job URL</a>
      </td>
      <td>${escapeHtml(a.jobLocation)}</td>
      <td><strong>${a.matchPercentage}%</strong></td>
      <td>${escapeHtml(a.applicationDate || "")}</td>
      <td>${statusPill(a.status)}</td>
      <td style="font-size:12px;">
        ${a.portalConfirmed
          ? `<span style="color:var(--success);font-weight:600;">${escapeHtml(a.portalConfirmationText)}</span>`
          : escapeHtml(a.errorMessage || "Awaiting user approval")}
      </td>
      <td>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="btn btn-outline btn-sm" onclick="openReviewModal(${a.id})">Review</button>
          ${a.status === 'AWAITING_APPROVAL' || a.status === 'PREPARED'
            ? `<button class="btn btn-success btn-sm" onclick="approveAndSubmit(${a.id})">Approve &amp; Submit</button>
               <button class="btn btn-danger btn-sm" onclick="rejectApplication(${a.id})">Reject</button>`
            : ''}
        </div>
      </td>
    </tr>
  `).join("");
}

async function openReviewModal(appId) {
  const app = cachedApplications.find(a => a.id === appId);
  if (!app) return;

  document.getElementById("reviewModalTitle").textContent = `${app.jobTitle} — ${app.companyName}`;
  const body = document.getElementById("reviewModalBody");

  let screenshotHtml = "";
  if (app.preSubmitScreenshotUrl) {
    const blobUrl = await ApiClient.fetchBlobUrl(app.preSubmitScreenshotUrl);
    if (blobUrl) {
      screenshotHtml = `<div><label>Pre-Submission Browser Screenshot</label><img src="${blobUrl}" class="screenshot-preview" alt="Pre-submit form review" /></div>`;
    }
  }

  const fieldsHtml = Object.entries(app.preparedPayload || {})
    .map(([k, v]) => `<tr><th style="width:35%;">${escapeHtml(k)}</th><td>${escapeHtml(v)}</td></tr>`)
    .join("");

  const logsHtml = (app.stepLogs || []).map(l => `<li>${escapeHtml(l)}</li>`).join("");

  body.innerHTML = `
    <div class="alert-banner alert-info">
      <span>Status: <strong>${escapeHtml(app.status)}</strong> | Match Score: <strong>${app.matchPercentage}%</strong></span>
      <a href="${escapeHtml(app.jobUrl)}" target="_blank" class="btn btn-outline btn-sm">Open Portal Page</a>
    </div>
    <div>
      <label>Prepared Form Fields (Verified Resume Data Only)</label>
      <table style="margin-top:6px;">${fieldsHtml || '<tr><td>No fields recorded yet</td></tr>'}</table>
    </div>
    <div>
      <label>Selenium Execution Trace</label>
      <ul style="padding-left:20px;font-size:12px;margin-top:6px;color:var(--text-secondary);">${logsHtml}</ul>
    </div>
    ${screenshotHtml}
    ${(app.status === 'AWAITING_APPROVAL' || app.status === 'PREPARED') ? `
      <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:10px;">
        <button class="btn btn-danger" onclick="rejectApplication(${app.id}); closeReviewModal();">Reject Application</button>
        <button class="btn btn-success" onclick="approveAndSubmit(${app.id}); closeReviewModal();">Approve &amp; Submit Application</button>
      </div>
    ` : ''}
  `;
  document.getElementById("reviewModal").classList.add("open");
}

function closeReviewModal() {
  document.getElementById("reviewModal").classList.remove("open");
}

async function prepareApplication(jobId) {
  try {
    showToast("Launching Selenium WebDriver to prepare form (will pause before submit)...");
    const app = await ApiClient.request(`/api/applications/prepare/${jobId}?headless=${isHeadless()}`, { method: "POST" });
    showToast(`Prepared application for ${app.companyName} — Status: ${app.status}`);
    await loadAllData();
    switchTab("applications");
  } catch (err) {
    showToast(err.message);
  }
}

async function approveAndSubmit(appId) {
  if (!confirm("Confirm final submission of this job application with your verified resume?")) {
    return;
  }
  try {
    showToast("Submitting approved application and verifying portal confirmation...");
    const app = await ApiClient.request(`/api/applications/${appId}/approve-submit`, {
      method: "POST",
      body: JSON.stringify({ headless: isHeadless() })
    });
    showToast(app.portalConfirmed ? `Confirmed: ${app.portalConfirmationText}` : `Status: ${app.status}`);
    await loadAllData();
  } catch (err) {
    showToast(err.message);
  }
}

async function rejectApplication(appId) {
  const reason = prompt("Reason for rejecting/skipping this application:", "Skipped by user");
  if (reason === null) return;
  try {
    await ApiClient.request(`/api/applications/${appId}/reject`, {
      method: "POST",
      body: JSON.stringify({ reason })
    });
    showToast("Application marked as Rejected.");
    await loadAllData();
  } catch (err) {
    showToast(err.message);
  }
}

async function loadScheduleConfig() {
  const cfg = await ApiClient.request("/api/scheduler");
  document.getElementById("schedEnabled").checked = cfg.enabled;
  document.getElementById("schedTime").value = cfg.dailyRunTime || "09:00";
  document.getElementById("schedMaxApps").value = cfg.maxApplicationsPerRun || 10;
  document.getElementById("schedMinMatch").value = cfg.minMatchThreshold ?? 55;
  document.getElementById("schedAutoDiscover").checked = cfg.autoJobDiscovery;
  document.getElementById("schedAutoMatch").checked = cfg.autoResumeMatching;
  document.getElementById("schedAutoPrepare").checked = cfg.autoFormPreparation;
  document.getElementById("schedNotifs").checked = cfg.approvalNotificationsEnabled;
  document.getElementById("schedLastRun").value = cfg.lastRunAt ? new Date(cfg.lastRunAt).toLocaleString() : "Never";
}

async function loadPortalConfigs() {
  const portals = await ApiClient.request("/api/portals");
  const container = document.getElementById("portalConfigsList");
  container.innerHTML = portals.map(p => `
    <div style="border:1px solid var(--border);border-radius:8px;padding:12px;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
        <strong>${escapeHtml(p.displayName)}</strong>
        <label class="checkbox-row">
          <input type="checkbox" id="portal-en-${p.portal}" ${p.enabled ? "checked" : ""} />
          <span>Enabled</span>
        </label>
      </div>
      <div class="form-grid">
        <div class="form-group">
          <label>Chrome User Data Dir (Authenticated Session)</label>
          <input type="text" id="portal-dir-${p.portal}" value="${escapeHtml(p.chromeUserDataDir || "")}" placeholder="C:\\Users\\You\\AppData\\Local\\Google\\Chrome\\User Data" />
        </div>
        <div class="form-group">
          <label>Chrome Profile Name</label>
          <input type="text" id="portal-prof-${p.portal}" value="${escapeHtml(p.chromeProfileName || "Default")}" />
        </div>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;">
        <span style="font-size:11px;color:var(--text-muted);">${p.maskedUsername ? "Hint: " + escapeHtml(p.maskedUsername) : "Uses active Chrome session"}</span>
        <button class="btn btn-outline btn-sm" onclick="savePortalConfig('${p.portal}')">Save ${escapeHtml(p.displayName)}</button>
      </div>
    </div>
  `).join("");
}

async function savePortalConfig(portal) {
  try {
    await ApiClient.request(`/api/portals/${portal}`, {
      method: "PUT",
      body: JSON.stringify({
        portal,
        enabled: document.getElementById(`portal-en-${portal}`).checked,
        useAuthenticatedBrowserSession: true,
        chromeUserDataDir: document.getElementById(`portal-dir-${portal}`).value,
        chromeProfileName: document.getElementById(`portal-prof-${portal}`).value
      })
    });
    showToast(`Saved ${portal} session settings.`);
  } catch (err) {
    showToast(err.message);
  }
}

async function runFullPipeline() {
  try {
    showToast("Running automated discovery, filtering, matching, and form preparation...");
    const log = await ApiClient.request(`/api/scheduler/run-now?headless=${isHeadless()}`, { method: "POST" });
    showToast(log.summaryMessage);
    await loadAllData();
  } catch (err) {
    showToast(err.message);
  }
}

// Event Listeners
document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll(".nav-btn").forEach(btn => {
    btn.addEventListener("click", () => switchTab(btn.dataset.tab));
  });

  document.getElementById("toggleAuthModeBtn").addEventListener("click", () => {
    authRegisterMode = !authRegisterMode;
    renderAuthMode();
  });

  document.getElementById("authForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const errEl = document.getElementById("authError");
    errEl.style.display = "none";
    try {
      const endpoint = authRegisterMode ? "/api/auth/register" : "/api/auth/login";
      const body = {
        email: document.getElementById("authEmail").value,
        password: document.getElementById("authPassword").value
      };
      if (authRegisterMode) {
        body.fullName = document.getElementById("authFullName").value || "Candidate";
      }
      const resp = await ApiClient.request(endpoint, { method: "POST", body: JSON.stringify(body) });
      ApiClient.setSession(resp);
      await loadAllData();
    } catch (err) {
      errEl.textContent = err.message;
      errEl.style.display = "block";
    }
  });

  document.getElementById("logoutBtn").addEventListener("click", () => {
    ApiClient.clearSession();
    ensureAuth();
  });

  window.addEventListener("auth:required", ensureAuth);

  document.getElementById("uploadResumeBtn").addEventListener("click", async () => {
    const fileInput = document.getElementById("resumeFileInput");
    if (!fileInput.files || !fileInput.files[0]) {
      showToast("Please select a PDF resume file first.");
      return;
    }
    const formData = new FormData();
    formData.append("file", fileInput.files[0]);
    try {
      const resp = await ApiClient.request("/api/resume/upload", { method: "POST", body: formData });
      populateResumeForm(resp);
      showToast("PDF analyzed! Please review and click 'Verify & Save Profile'.");
      await loadDashboardSummary();
    } catch (err) {
      showToast(err.message);
    }
  });

  document.getElementById("resumeVerifyForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      const payload = {
        fullName: document.getElementById("profFullName").value,
        email: document.getElementById("profEmail").value,
        countryCode: document.getElementById("profCountryCode").value,
        mobileNumber: document.getElementById("profMobile").value,
        gender: document.getElementById("profGender").value,
        currentCity: document.getElementById("profCity").value,
        currentLocality: document.getElementById("profLocality").value,
        education: document.getElementById("profEducation").value,
        specialization: document.getElementById("profSpecialization").value,
        collegeName: document.getElementById("profCollege").value,
        graduationYear: parseInt(document.getElementById("profGradYear").value, 10),
        experienceLabel: document.getElementById("profExpLabel").value,
        experienceYears: parseFloat(document.getElementById("profExpYears").value),
        technicalSkills: document.getElementById("profSkills").value,
        certifications: document.getElementById("profCertifications").value,
        projects: document.getElementById("profProjects").value,
        preferredRoles: document.getElementById("profPreferredRoles").value,
        preferredLocations: document.getElementById("profPreferredLocations").value
      };
      const resp = await ApiClient.request("/api/resume/verify", {
        method: "PUT",
        body: JSON.stringify(payload)
      });
      populateResumeForm(resp);
      showToast("Profile verified and saved!");
      await loadDashboardSummary();
    } catch (err) {
      showToast(err.message);
    }
  });

  document.getElementById("discoverJobsBtn").addEventListener("click", async () => {
    try {
      const res = await ApiClient.request("/api/jobs/discover", { method: "POST", body: "{}" });
      showToast(`Discovered ${res.newlySaved} new jobs (${res.eligibleCount} eligible, ${res.duplicatesPrevented} duplicates prevented).`);
      await loadAllData();
    } catch (err) {
      showToast(err.message);
    }
  });

  document.getElementById("rematchJobsBtn").addEventListener("click", async () => {
    try {
      const res = await ApiClient.request("/api/jobs/rematch", { method: "POST" });
      showToast(`Recalculated match scores for ${res.rematchedJobs} eligible jobs.`);
      await loadJobs();
    } catch (err) {
      showToast(err.message);
    }
  });

  document.getElementById("importUrlForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      const job = await ApiClient.request("/api/jobs/import-url", {
        method: "POST",
        body: JSON.stringify({
          jobUrl: document.getElementById("importJobUrl").value,
          companyName: document.getElementById("importCompany").value,
          jobTitle: document.getElementById("importTitle").value
        })
      });
      showToast(`Imported ${job.jobTitle} (${job.matchPercentage}% match).`);
      e.target.reset();
      await loadAllData();
    } catch (err) {
      showToast(err.message);
    }
  });

  document.querySelectorAll(".job-filter-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".job-filter-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      currentJobsFilter = btn.dataset.filter;
      loadJobs();
    });
  });

  document.querySelectorAll(".app-filter-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".app-filter-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      currentAppStatusFilter = btn.dataset.status;
      loadApplications();
    });
  });

  document.getElementById("scheduleForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      await ApiClient.request("/api/scheduler", {
        method: "PUT",
        body: JSON.stringify({
          enabled: document.getElementById("schedEnabled").checked,
          dailyRunTime: document.getElementById("schedTime").value,
          maxApplicationsPerRun: parseInt(document.getElementById("schedMaxApps").value, 10),
          minMatchThreshold: parseFloat(document.getElementById("schedMinMatch").value),
          autoJobDiscovery: document.getElementById("schedAutoDiscover").checked,
          autoResumeMatching: document.getElementById("schedAutoMatch").checked,
          autoFormPreparation: document.getElementById("schedAutoPrepare").checked,
          approvalNotificationsEnabled: document.getElementById("schedNotifs").checked
        })
      });
      showToast("Automation schedule updated.");
      await loadScheduleConfig();
    } catch (err) {
      showToast(err.message);
    }
  });

  document.getElementById("markNotifsReadBtn").addEventListener("click", async () => {
    await ApiClient.request("/api/dashboard/notifications/mark-read", { method: "POST" });
    await loadDashboardSummary();
  });

  document.getElementById("refreshAllBtn").addEventListener("click", loadAllData);
  document.getElementById("runPipelineTopBtn").addEventListener("click", runFullPipeline);
  document.getElementById("runScheduleNowBtn").addEventListener("click", runFullPipeline);

  loadAllData();
});
