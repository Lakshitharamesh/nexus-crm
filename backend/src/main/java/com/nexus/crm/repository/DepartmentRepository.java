package com.nexus.crm.repository;

import com.nexus.crm.entity.Department;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface DepartmentRepository extends JpaRepository<Department, Long> {
    List<Department> findByDeletedFalseOrderByNameAsc();
    Optional<Department> findByNameAndDeletedFalse(String name);
}
