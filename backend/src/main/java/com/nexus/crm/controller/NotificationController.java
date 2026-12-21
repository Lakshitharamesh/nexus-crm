package com.nexus.crm.controller;

import com.nexus.crm.entity.Notification;
import com.nexus.crm.exception.ResourceNotFoundException;
import com.nexus.crm.repository.NotificationRepository;
import com.nexus.crm.security.UserPrincipal;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/notifications")
public class NotificationController {

    private final NotificationRepository notificationRepository;

    public NotificationController(NotificationRepository notificationRepository) {
        this.notificationRepository = notificationRepository;
    }

    public record NotificationDto(Long id, String title, String message, String type, boolean read, String link, String createdAt) {}

    @GetMapping
    @Transactional(readOnly = true)
    public ResponseEntity<Map<String, Object>> list(@AuthenticationPrincipal UserPrincipal principal) {
        List<NotificationDto> items = notificationRepository.findTop20ByUserIdOrderByCreatedAtDesc(principal.getId())
                .stream()
                .map(n -> new NotificationDto(n.getId(), n.getTitle(), n.getMessage(), n.getType(), n.isRead(), n.getLink(), n.getCreatedAt().toString()))
                .toList();
        long unreadCount = notificationRepository.countByUserIdAndReadFalse(principal.getId());
        return ResponseEntity.ok(Map.of("items", items, "unreadCount", unreadCount));
    }

    @PatchMapping("/{id}/read")
    @Transactional
    public ResponseEntity<Void> markRead(@PathVariable Long id, @AuthenticationPrincipal UserPrincipal principal) {
        Notification n = notificationRepository.findById(id)
                .filter(item -> item.getUser().getId().equals(principal.getId()))
                .orElseThrow(() -> new ResourceNotFoundException("Notification", id));
        n.setRead(true);
        notificationRepository.save(n);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/read-all")
    @Transactional
    public ResponseEntity<Void> markAllRead(@AuthenticationPrincipal UserPrincipal principal) {
        List<Notification> list = notificationRepository.findTop20ByUserIdOrderByCreatedAtDesc(principal.getId());
        list.forEach(n -> n.setRead(true));
        notificationRepository.saveAll(list);
        return ResponseEntity.noContent().build();
    }
}
