package com.nexus.crm.repository;

import com.nexus.crm.entity.Company;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CompanyRepository extends JpaRepository<Company, Long> {
    List<Company> findByDeletedFalseOrderByNameAsc();
    Optional<Company> findByNameIgnoreCaseAndDeletedFalse(String name);
}
