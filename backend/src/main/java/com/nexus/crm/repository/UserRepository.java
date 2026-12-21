package com.nexus.crm.repository;

import com.nexus.crm.entity.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmailAndDeletedFalse(String email);
    boolean existsByEmailAndDeletedFalse(String email);
    boolean existsByEmail(String email);

    @Query("""
        SELECT u FROM User u
        WHERE u.deleted = false
          AND (:search IS NULL OR LOWER(u.fullName) LIKE LOWER(CONCAT('%', :search, '%'))
               OR LOWER(u.email) LIKE LOWER(CONCAT('%', :search, '%')))
          AND (:roleName IS NULL OR u.role.name = :roleName)
        """)
    Page<User> searchUsers(@Param("search") String search, @Param("roleName") String roleName, Pageable pageable);
}
