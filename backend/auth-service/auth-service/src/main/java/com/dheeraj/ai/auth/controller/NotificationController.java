package com.dheeraj.ai.auth.controller;

import com.dheeraj.ai.auth.dto.ApiResponse;
import com.dheeraj.ai.auth.dto.NotificationResponse;
import com.dheeraj.ai.auth.entity.User;
import com.dheeraj.ai.auth.service.NotificationService;
import com.dheeraj.ai.auth.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Tag(name = "Notifications", description = "System & Account Notifications Endpoints")
@RestController
@RequestMapping("/api/notifications")
@PreAuthorize("hasAnyRole('USER','ADMIN')")
public class NotificationController {

    private final NotificationService notificationService;
    private final UserService userService;

    public NotificationController(NotificationService notificationService, UserService userService) {
        this.notificationService = notificationService;
        this.userService = userService;
    }

    @Operation(summary = "Get current user notifications")
    @GetMapping
    public List<NotificationResponse> getUserNotifications(Authentication authentication) {
        User user = userService.getUserByEmail(authentication.getName());
        return notificationService.getUserNotifications(user);
    }

    @Operation(summary = "Mark notification as read")
    @PutMapping("/{id}/read")
    public ApiResponse markAsRead(Authentication authentication, @PathVariable Long id) {
        User user = userService.getUserByEmail(authentication.getName());
        notificationService.markAsRead(id, user);
        return new ApiResponse(true, "Notification marked as read");
    }
}
