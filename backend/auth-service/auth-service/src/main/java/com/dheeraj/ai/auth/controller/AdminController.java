package com.dheeraj.ai.auth.controller;

import com.dheeraj.ai.auth.dto.ApiResponse;
import com.dheeraj.ai.auth.dto.UpdateUserRoleRequest;
import com.dheeraj.ai.auth.dto.UserAdminResponse;
import com.dheeraj.ai.auth.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Tag(name = "Admin Management", description = "Administrator User Administration Endpoints")
@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final UserService userService;

    public AdminController(UserService userService) {
        this.userService = userService;
    }

    @Operation(summary = "Admin dashboard status message")
    @GetMapping("/dashboard")
    public String adminDashboard() {
        return "Welcome Admin";
    }

    @Operation(summary = "Get all registered users")
    @GetMapping("/users")
    public List<UserAdminResponse> getAllUsers() {
        return userService.getAllUsers();
    }

    @Operation(summary = "Get registered user details by ID")
    @GetMapping("/users/{id}")
    public UserAdminResponse getUserById(@PathVariable Long id) {
        return userService.getUserById(id);
    }

    @Operation(summary = "Toggle user enabled/disabled status")
    @PutMapping("/users/{id}/toggle-enabled")
    public UserAdminResponse toggleUserEnabled(@PathVariable Long id) {
        return userService.toggleUserEnabled(id);
    }

    @Operation(summary = "Toggle user account locked/unlocked status")
    @PutMapping("/users/{id}/toggle-locked")
    public UserAdminResponse toggleUserLocked(@PathVariable Long id) {
        return userService.toggleUserLocked(id);
    }

    @Operation(summary = "Update user role (USER / ADMIN)")
    @PutMapping("/users/{id}/role")
    public UserAdminResponse updateUserRole(@PathVariable Long id,
                                            @Valid @RequestBody UpdateUserRoleRequest request) {
        return userService.updateUserRole(id, request);
    }

    @Operation(summary = "Delete user account")
    @DeleteMapping("/users/{id}")
    public ApiResponse deleteUser(@PathVariable Long id) {
        return userService.deleteUser(id);
    }
}