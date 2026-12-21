package com.nexus.crm.repository;

import com.nexus.crm.entity.Task;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface TaskRepository extends JpaRepository<Task, Long> {
    long countByDeletedFalseAndStatusNot(String status);
    List<Task> findByDeletedFalseOrderByDueDateAsc();

    @Query("""
        SELECT t FROM Task t
        WHERE t.deleted = false
          AND (:search IS NULL OR LOWER(t.title) LIKE LOWER(CONCAT('%', :search, '%')))
          AND (:status IS NULL OR t.status = :status)
          AND (:priority IS NULL OR t.priority = :priority)
          AND (:assignedToId IS NULL OR t.assignedTo.id = :assignedToId)
        """)
    Page<Task> searchTasks(
            @Param("search") String search,
            @Param("status") String status,
            @Param("priority") String priority,
            @Param("assignedToId") Long assignedToId,
            Pageable pageable
    );
}
