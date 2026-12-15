package com.stylecut.controller;

import com.stylecut.entity.Barber;
import com.stylecut.service.CatalogService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/barbers")
public class BarberController {

    private final CatalogService catalogService;

    public BarberController(CatalogService catalogService) {
        this.catalogService = catalogService;
    }

    @GetMapping
    public ResponseEntity<List<Barber>> getBarbers(
            @RequestParam(required = false, defaultValue = "false") boolean includeAll) {
        return ResponseEntity.ok(includeAll ? catalogService.getAllBarbers() : catalogService.getActiveBarbers());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Barber> getBarberById(@PathVariable Long id) {
        return ResponseEntity.ok(catalogService.getBarberById(id));
    }
}
