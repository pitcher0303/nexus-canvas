package com.nexus.canvas.application.identity;

import com.nexus.canvas.domain.common.Color;
import com.nexus.canvas.domain.identity.Role;
import com.nexus.canvas.domain.identity.User;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.identity.UserTag;

import java.time.Instant;
import java.util.List;
import java.util.stream.Collectors;

public record UserView(
        UserId id,
        String loginId,
        String email,
        String name,
        Role role,
        Color color,
        List<String> tags,
        Instant deactivatedAt,
        Instant createdAt
) {
    public static UserView of(User user) {
        return new UserView(user.getId(), user.getLoginId().value(), user.getEmail(), user.getName(), user.getRole(), user.getColor(), user.getTags().stream().map(UserTag::getValue).collect(Collectors.toList()), user.getDeactivatedAt(), user.getCreatedAt());
    }

    public boolean isActive() {
        return deactivatedAt == null;
    }
}
