package com.nexus.crm.controller;

import com.nexus.crm.dto.deal.DealDtos.*;
import com.nexus.crm.security.UserPrincipal;
import com.nexus.crm.service.DealService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/deals")
@PreAuthorize("hasAnyRole('SUPER_ADMIN','CRM_ADMIN','SALES_MANAGER','SALES_REP')")
public class DealController {

    private final DealService dealService;

    public DealController(DealService dealService) {
        this.dealService = dealService;
    }

    @GetMapping("/board")
    public ResponseEntity<PipelineBoardResponse> getBoard() {
        return ResponseEntity.ok(dealService.getBoard());
    }

    @PostMapping
    public ResponseEntity<DealDto> create(@Valid @RequestBody DealRequest request, @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.status(HttpStatus.CREATED).body(dealService.create(request, principal.getId()));
    }

    @PutMapping("/{id}")
    public ResponseEntity<DealDto> update(@PathVariable Long id, @Valid @RequestBody DealRequest request, @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(dealService.update(id, request, principal.getId()));
    }

    @PatchMapping("/{id}/stage")
    public ResponseEntity<DealDto> moveStage(@PathVariable Long id, @Valid @RequestBody MoveStageRequest request, @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(dealService.moveStage(id, request.stageId(), principal.getId()));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        dealService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
