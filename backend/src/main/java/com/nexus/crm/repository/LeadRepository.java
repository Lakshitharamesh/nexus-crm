package com.nexus.crm.repository;

import com.nexus.crm.entity.Lead;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;

public interface LeadRepository extends JpaRepository<Lead, Long> {
    long countByDeletedFalse();
    long countByDeletedFalseAndCreatedAtAfter(Instant since);
    long countByDeletedFalseAndStatus(String status);
    List<Lead> findByDeletedFalseOrderByCreatedAtDesc();

    @Query("""
        SELECT l FROM Lead l
        WHERE l.deleted = false
          AND (:search IS NULL OR LOWER(l.name) LIKE LOWER(CONCAT('%', :search, '%'))
               OR LOWER(l.email) LIKE LOWER(CONCAT('%', :search, '%'))
               OR LOWER(l.companyName) LIKE LOWER(CONCAT('%', :search, '%')))
          AND (:status IS NULL OR l.status = :status)
          AND (:source IS NULL OR l.source = :source)
          AND (:priority IS NULL OR l.priority = :priority)
          AND (:assignedToId IS NULL OR l.assignedTo.id = :assignedToId)
        """)
    Page<Lead> searchLeads(
            @Param("search") String search,
            @Param("status") String status,
            @Param("source") String source,
            @Param("priority") String priority,
            @Param("assignedToId") Long assignedToId,
            Pageable pageable
    );
}
