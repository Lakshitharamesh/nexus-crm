package com.nexus.crm.repository;

import com.nexus.crm.entity.Note;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface NoteRepository extends JpaRepository<Note, Long> {
    List<Note> findByCustomerIdOrderByCreatedAtDesc(Long customerId);
    List<Note> findByLeadIdOrderByCreatedAtDesc(Long leadId);
    List<Note> findByDealIdOrderByCreatedAtDesc(Long dealId);
}
