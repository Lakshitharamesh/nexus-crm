package com.nexus.crm.repository;

import com.nexus.crm.entity.LeadStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface LeadStatusRepository extends JpaRepository<LeadStatus, Long> {
    List<LeadStatus> findAllByOrderByDisplayOrderAsc();
    Optional<LeadStatus> findByNameIgnoreCase(String name);
}
