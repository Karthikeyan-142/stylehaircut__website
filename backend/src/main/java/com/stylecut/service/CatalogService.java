package com.stylecut.service;

import com.stylecut.dto.AdminDto;
import com.stylecut.entity.Barber;
import com.stylecut.entity.Hairstyle;
import com.stylecut.entity.SalonService;
import com.stylecut.exception.ResourceNotFoundException;
import com.stylecut.repository.BarberRepository;
import com.stylecut.repository.HairstyleRepository;
import com.stylecut.repository.SalonServiceRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class CatalogService {

    private final SalonServiceRepository serviceRepository;
    private final HairstyleRepository hairstyleRepository;
    private final BarberRepository barberRepository;

    public CatalogService(
            SalonServiceRepository serviceRepository,
            HairstyleRepository hairstyleRepository,
            BarberRepository barberRepository) {
        this.serviceRepository = serviceRepository;
        this.hairstyleRepository = hairstyleRepository;
        this.barberRepository = barberRepository;
    }

    // Services
    @Transactional(readOnly = true)
    public List<SalonService> getActiveServices() {
        return serviceRepository.findByActiveTrue();
    }

    @Transactional(readOnly = true)
    public List<SalonService> getAllServices() {
        return serviceRepository.findAll();
    }

    @Transactional(readOnly = true)
    public SalonService getServiceById(Long id) {
        return serviceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Salon service not found with id: " + id));
    }

    @Transactional
    public SalonService updateService(Long id, AdminDto.ServiceUpdateDto dto) {
        SalonService service = getServiceById(id);
        if (dto.getName() != null) service.setName(dto.getName());
        if (dto.getDescription() != null) service.setDescription(dto.getDescription());
        if (dto.getPrice() != null && dto.getPrice() > 0) service.setPrice(dto.getPrice());
        if (dto.getDurationMinutes() != null && dto.getDurationMinutes() > 0) service.setDurationMinutes(dto.getDurationMinutes());
        if (dto.getActive() != null) service.setActive(dto.getActive());
        return serviceRepository.save(service);
    }

    // Hairstyles
    @Transactional(readOnly = true)
    public List<Hairstyle> getActiveHairstyles(String category) {
        if (category != null && !category.equalsIgnoreCase("ALL") && !category.isBlank()) {
            return hairstyleRepository.findByCategoryAndActiveTrue(category);
        }
        return hairstyleRepository.findByActiveTrue();
    }

    @Transactional(readOnly = true)
    public List<Hairstyle> getAllHairstyles() {
        return hairstyleRepository.findAll();
    }

    @Transactional(readOnly = true)
    public Hairstyle getHairstyleById(Long id) {
        return hairstyleRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Hairstyle not found with id: " + id));
    }

    @Transactional
    public Hairstyle toggleHairstyleActive(Long id) {
        Hairstyle h = getHairstyleById(id);
        h.setActive(!h.isActive());
        return hairstyleRepository.save(h);
    }

    // Barbers
    @Transactional(readOnly = true)
    public List<Barber> getActiveBarbers() {
        return barberRepository.findByActiveTrue();
    }

    @Transactional(readOnly = true)
    public List<Barber> getAllBarbers() {
        return barberRepository.findAll();
    }

    @Transactional(readOnly = true)
    public Barber getBarberById(Long id) {
        return barberRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Barber not found with id: " + id));
    }

    @Transactional
    public Barber createBarber(AdminDto.BarberCreateDto dto) {
        String cleanName = dto.getName() != null ? dto.getName().trim() : "";
        if (cleanName.isEmpty()) {
            throw new IllegalArgumentException("Barber name is required");
        }
        Integer exp = (dto.getExperienceYears() != null && dto.getExperienceYears() >= 0)
                ? dto.getExperienceYears()
                : 3;
        String specialties = (dto.getSpecialties() != null && !dto.getSpecialties().isBlank())
                ? dto.getSpecialties().trim()
                : "Precision Haircuts & Classic Fades";
        String workingHours = (dto.getWorkingHours() != null && !dto.getWorkingHours().isBlank())
                ? dto.getWorkingHours().trim()
                : "09:00 - 18:00";
        String imageUrl = (dto.getImageUrl() != null && !dto.getImageUrl().isBlank())
                ? dto.getImageUrl().trim()
                : "assets/images/barber-arjun-profile.jpg";

        Barber barber = new Barber(cleanName, exp, specialties, imageUrl, workingHours);
        barber.setActive(dto.getActive() == null || dto.getActive());
        return barberRepository.save(barber);
    }

    @Transactional
    public Barber updateBarber(Long id, AdminDto.BarberUpdateDto dto) {
        Barber barber = getBarberById(id);
        if (dto.getName() != null && !dto.getName().isBlank()) barber.setName(dto.getName().trim());
        if (dto.getSpecialties() != null) barber.setSpecialties(dto.getSpecialties());
        if (dto.getWorkingHours() != null) barber.setWorkingHours(dto.getWorkingHours());
        if (dto.getExperienceYears() != null) barber.setExperienceYears(dto.getExperienceYears());
        if (dto.getImageUrl() != null && !dto.getImageUrl().isBlank()) barber.setImageUrl(dto.getImageUrl().trim());
        if (dto.getActive() != null) barber.setActive(dto.getActive());
        return barberRepository.save(barber);
    }

    @Transactional
    public void deleteBarber(Long id) {
        Barber barber = getBarberById(id);
        barberRepository.delete(barber);
    }
}
