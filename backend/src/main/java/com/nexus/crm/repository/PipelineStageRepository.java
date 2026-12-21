package com.nexus.crm.repository;

import com.nexus.crm.entity.PipelineStage;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PipelineStageRepository extends JpaRepository<PipelineStage, Long> {
    List<PipelineStage> findAllByOrderByDisplayOrderAsc();
    Optional<PipelineStage> findByNameIgnoreCase(String name);
}
