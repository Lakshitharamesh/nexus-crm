package com.nexus.crm.repository;

import com.nexus.crm.entity.Employee;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface EmployeeRepository extends JpaRepository<Employee, Long> {
    Optional<Employee> findByUserIdAndDeletedFalse(Long userId);
    List<Employee> findByDeletedFalseOrderByUserFullNameAsc();

    @Query("""
        SELECT e FROM Employee e
        WHERE e.deleted = false
          AND (:search IS NULL OR LOWER(e.user.fullName) LIKE LOWER(CONCAT('%', :search, '%'))
               OR LOWER(e.user.email) LIKE LOWER(CONCAT('%', :search, '%'))
               OR LOWER(e.jobTitle) LIKE LOWER(CONCAT('%', :search, '%')))
          AND (:departmentId IS NULL OR e.department.id = :departmentId)
        """)
    Page<Employee> searchEmployees(@Param("search") String search, @Param("departmentId") Long departmentId, Pageable pageable);
}
