package com.nexus.crm.repository;

import com.nexus.crm.entity.Customer;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface CustomerRepository extends JpaRepository<Customer, Long> {
    long countByDeletedFalse();
    Optional<Customer> findByEmailIgnoreCaseAndDeletedFalse(String email);
    List<Customer> findByDeletedFalseOrderByCreatedAtDesc();

    @Query("""
        SELECT c FROM Customer c
        LEFT JOIN c.company comp
        WHERE c.deleted = false
          AND (:search IS NULL OR LOWER(CONCAT(c.firstName, ' ', c.lastName)) LIKE LOWER(CONCAT('%', :search, '%'))
               OR LOWER(c.email) LIKE LOWER(CONCAT('%', :search, '%'))
               OR LOWER(comp.name) LIKE LOWER(CONCAT('%', :search, '%')))
          AND (:segment IS NULL OR c.segment = :segment)
          AND (:status IS NULL OR c.status = :status)
          AND (:managerId IS NULL OR c.assignedManager.id = :managerId)
        """)
    Page<Customer> searchCustomers(
            @Param("search") String search,
            @Param("segment") String segment,
            @Param("status") String status,
            @Param("managerId") Long managerId,
            Pageable pageable
    );
}
