package com.jobauto.controller;

import com.jobauto.dto.ResumeDto;
import com.jobauto.service.ResumeService;
import jakarta.validation.Valid;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/resume")
public class ResumeController {

    private final ResumeService resumeService;

    public ResumeController(ResumeService resumeService) {
        this.resumeService = resumeService;
    }

    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ResumeDto.ResumeProfileResponse> uploadResume(@RequestParam("file") MultipartFile file) {
        return ResponseEntity.ok(resumeService.uploadAndAnalyze(file));
    }

    @GetMapping("/current")
    public ResponseEntity<ResumeDto.ResumeProfileResponse> getCurrentResume() {
        return ResponseEntity.ok(resumeService.getCurrentProfile());
    }

    @PutMapping("/verify")
    public ResponseEntity<ResumeDto.ResumeProfileResponse> verifyResume(
            @Valid @RequestBody ResumeDto.ResumeVerificationRequest request) {
        return ResponseEntity.ok(resumeService.verifyAndUpdateProfile(request));
    }
}
