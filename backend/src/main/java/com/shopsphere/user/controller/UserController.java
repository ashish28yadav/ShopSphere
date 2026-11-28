package com.shopsphere.user.controller;

import com.shopsphere.user.dto.UserProfileResponse;
import com.shopsphere.user.service.UserService;
import java.security.Principal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/users")
public class UserController {
    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping("/me")
    public UserProfileResponse currentProfile(Principal principal) {
        return userService.currentProfile(principal.getName());
    }
}
