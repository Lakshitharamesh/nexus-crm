package com.nexus.crm.repository;

import com.nexus.crm.entity.Activity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface ActivityRepository extends JpaRepository<Activity, Long> {
    List<Activity> findTop15ByOrderByActivityDateDesc();
    List<Activity> findByCustomerIdOrderByActivityDateDesc(Long customerId);
    List<Activity> findByTypeAndActivityDateAfterOrderByActivityDateAsc(String type, LocalDateTime after);

    @Query("""
        SELECT a FROM Activity a
        WHERE (:type IS NULL OR a.type = :type)
          AND (:customerId IS NULL OR a.customer.id = :customerId)
          AND (:leadId IS NULL OR a.lead.id = :leadId)
          AND (:search IS NULL OR LOWER(a.subject) LIKE LOWER(CONCAT('%', :search, '%'))
               OR LOWER(a.description) LIKE LOWER(CONCAT('%', :search, '%')))
        ORDER BY a.activityDate DESC
        """)
    Page<Activity> searchActivities(
            @Param("type") String type,
            @Param("customerId") Long customerId,
            @Param("leadId") Long leadId,
            @Param("search") String search,
            Pageable pageable
    );
}
