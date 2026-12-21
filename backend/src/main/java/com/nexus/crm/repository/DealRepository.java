package com.nexus.crm.repository;

import com.nexus.crm.entity.Deal;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.List;

public interface DealRepository extends JpaRepository<Deal, Long> {
    List<Deal> findByDeletedFalseOrderByCreatedAtDesc();
    List<Deal> findByCustomerIdAndDeletedFalseOrderByCreatedAtDesc(Long customerId);

    @Query("SELECT COUNT(d) FROM Deal d WHERE d.deleted = false AND d.stage.closedWon = false AND d.stage.closedLost = false")
    long countActiveDeals();

    @Query("SELECT COALESCE(SUM(d.amount), 0) FROM Deal d WHERE d.deleted = false AND d.stage.closedWon = true")
    BigDecimal sumWonRevenue();

    @Query("""
        SELECT d FROM Deal d
        WHERE d.deleted = false
          AND (:search IS NULL OR LOWER(d.title) LIKE LOWER(CONCAT('%', :search, '%')))
          AND (:stageId IS NULL OR d.stage.id = :stageId)
          AND (:assignedToId IS NULL OR d.assignedTo.id = :assignedToId)
        """)
    Page<Deal> searchDeals(
            @Param("search") String search,
            @Param("stageId") Long stageId,
            @Param("assignedToId") Long assignedToId,
            Pageable pageable
    );
}
