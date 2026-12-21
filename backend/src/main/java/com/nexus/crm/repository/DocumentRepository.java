package com.nexus.crm.repository;

import com.nexus.crm.entity.Document;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DocumentRepository extends JpaRepository<Document, Long> {
    List<Document> findByCustomerIdOrderByCreatedAtDesc(Long customerId);
}
