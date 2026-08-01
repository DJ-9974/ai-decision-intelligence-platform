package com.dheeraj.ai.auth.entity;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

@Getter
@RequiredArgsConstructor
public enum Role {

    USER("Standard User"),
    ADMIN("Administrator");

    private final String description;

}