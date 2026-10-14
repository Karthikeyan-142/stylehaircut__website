package com.stylecut.controller;

import com.stylecut.entity.Hairstyle;
import com.stylecut.service.CatalogService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/hairstyles")
public class HairstyleController {

    private final CatalogService catalogService;

    public HairstyleController(CatalogService catalogService) {
        this.catalogService = catalogService;
    }

    @GetMapping
    public ResponseEntity<List<Hairstyle>> getHairstyles(@RequestParam(required = false) String category) {
        return ResponseEntity.ok(catalogService.getActiveHairstyles(category));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Hairstyle> getHairstyleById(@PathVariable Long id) {
        return ResponseEntity.ok(catalogService.getHairstyleById(id));
    }
}
