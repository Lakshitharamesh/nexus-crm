package com.nexus.crm.controller;

import com.nexus.crm.entity.LeadStatus;
import com.nexus.crm.entity.PipelineStage;
import com.nexus.crm.entity.Role;
import com.nexus.crm.entity.SystemSetting;
import com.nexus.crm.exception.BadRequestException;
import com.nexus.crm.exception.ResourceNotFoundException;
import com.nexus.crm.repository.DealRepository;
import com.nexus.crm.repository.LeadRepository;
import com.nexus.crm.repository.LeadStatusRepository;
import com.nexus.crm.repository.PipelineStageRepository;
import com.nexus.crm.repository.RoleRepository;
import com.nexus.crm.repository.SystemSettingRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/settings")
@PreAuthorize("hasAnyRole('SUPER_ADMIN','CRM_ADMIN')")
public class SettingsController {

    private final SystemSettingRepository settingRepository;
    private final RoleRepository roleRepository;
    private final LeadStatusRepository leadStatusRepository;
    private final PipelineStageRepository pipelineStageRepository;
    private final DealRepository dealRepository;
    private final LeadRepository leadRepository;

    public SettingsController(
            SystemSettingRepository settingRepository,
            RoleRepository roleRepository,
            LeadStatusRepository leadStatusRepository,
            PipelineStageRepository pipelineStageRepository,
            DealRepository dealRepository,
            LeadRepository leadRepository
    ) {
        this.settingRepository = settingRepository;
        this.roleRepository = roleRepository;
        this.leadStatusRepository = leadStatusRepository;
        this.pipelineStageRepository = pipelineStageRepository;
        this.dealRepository = dealRepository;
        this.leadRepository = leadRepository;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public ResponseEntity<Map<String, Object>> getAllSettings() {
        List<SystemSetting> settings = settingRepository.findAll();
        List<Role> roles = roleRepository.findAll();
        List<LeadStatus> leadStatuses = leadStatusRepository.findAllByOrderByDisplayOrderAsc();
        List<PipelineStage> stages = pipelineStageRepository.findAllByOrderByDisplayOrderAsc();
        return ResponseEntity.ok(Map.of(
                "settings", settings,
                "roles", roles,
                "leadStatuses", leadStatuses,
                "pipelineStages", stages
        ));
    }

    @PutMapping
    @Transactional
    public ResponseEntity<Void> updateSettings(@RequestBody Map<String, String> updates) {
        updates.forEach((key, value) -> {
            SystemSetting s = settingRepository.findBySettingKey(key).orElseGet(() -> {
                SystemSetting ns = new SystemSetting();
                ns.setSettingKey(key);
                ns.setCategory(key.contains(".") ? key.substring(0, key.indexOf('.')).toUpperCase() : "GENERAL");
                return ns;
            });
            s.setSettingValue(value);
            settingRepository.save(s);
        });
        return ResponseEntity.noContent().build();
    }

    public record LeadStatusRequest(@NotBlank String name, int displayOrder, String color) {}

    @PostMapping("/lead-statuses")
    @Transactional
    public ResponseEntity<LeadStatus> addLeadStatus(@Valid @RequestBody LeadStatusRequest req) {
        LeadStatus ls = new LeadStatus();
        ls.setName(req.name().trim());
        ls.setDisplayOrder(req.displayOrder());
        ls.setColor(req.color() != null ? req.color() : "#3B82F6");
        return ResponseEntity.status(HttpStatus.CREATED).body(leadStatusRepository.save(ls));
    }

    @DeleteMapping("/lead-statuses/{id}")
    @Transactional
    public ResponseEntity<Void> deleteLeadStatus(@PathVariable Long id) {
        LeadStatus ls = leadStatusRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("LeadStatus", id));
        if (ls.isDefaultStatus() || ls.isConverted()) {
            throw new BadRequestException("Cannot delete default or converted lead status");
        }
        if (leadRepository.countByDeletedFalseAndStatus(ls.getName()) > 0) {
            throw new BadRequestException("Cannot delete lead status currently assigned to active leads");
        }
        leadStatusRepository.delete(ls);
        return ResponseEntity.noContent().build();
    }

    public record StageRequest(@NotBlank String name, int displayOrder, int defaultProbability, String color) {}

    @PostMapping("/pipeline-stages")
    @Transactional
    public ResponseEntity<PipelineStage> addPipelineStage(@Valid @RequestBody StageRequest req) {
        if (pipelineStageRepository.findByNameIgnoreCase(req.name().trim()).isPresent()) {
            throw new BadRequestException("Pipeline stage '" + req.name().trim() + "' already exists");
        }
        PipelineStage ps = new PipelineStage();
        ps.setName(req.name().trim());
        ps.setDisplayOrder(req.displayOrder());
        ps.setDefaultProbability(req.defaultProbability());
        ps.setColor(req.color() != null ? req.color() : "#1E3A8A");
        return ResponseEntity.status(HttpStatus.CREATED).body(pipelineStageRepository.save(ps));
    }

    @DeleteMapping("/pipeline-stages/{id}")
    @Transactional
    public ResponseEntity<Void> deletePipelineStage(@PathVariable Long id) {
        PipelineStage ps = pipelineStageRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("PipelineStage", id));
        if (ps.isClosedWon() || ps.isClosedLost()) {
            throw new BadRequestException("Cannot delete system Closed Won or Closed Lost stage");
        }
        boolean inUse = dealRepository.findByDeletedFalseOrderByCreatedAtDesc().stream()
                .anyMatch(d -> d.getStage().getId().equals(id));
        if (inUse) {
            throw new BadRequestException("Cannot delete pipeline stage that currently contains deals");
        }
        pipelineStageRepository.delete(ps);
        return ResponseEntity.noContent().build();
    }
}
