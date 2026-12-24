package com.nexus.canvas.domain.identity;

import com.nexus.canvas.domain.common.Guard;
import jakarta.persistence.AttributeOverride;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Embedded;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * 사용자 (애그리거트 루트). 비밀번호는 저장하지 않는다 (OAuth2/OIDC 로그인).
 * online(접속 중)은 저장하지 않고 조회 때 붙인다.
 */
@Entity
@Table(name = "users", uniqueConstraints = @UniqueConstraint(columnNames = "login_id"))
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class User {

    @EmbeddedId
    @AttributeOverride(name = "value", column = @Column(name = "id"))
    private UserId id;

    @Embedded
    @AttributeOverride(name = "value", column = @Column(name = "login_id", nullable = false))
    private LoginId loginId;

    @Column(nullable = false)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Role role;

    /** 아바타 색 (예: "#ff7a59") */
    @Column(nullable = false)
    private String color;

    /** 순서 있는 태그. 첫 번째가 대표 태그 */
    @ElementCollection
    @CollectionTable(name = "user_tags", joinColumns = @JoinColumn(name = "user_id"))
    @OrderColumn(name = "position")
    @Column(name = "tag", nullable = false, length = UserTags.MAX_LENGTH)
    private List<String> tags = new ArrayList<>();

    @ElementCollection
    @CollectionTable(name = "user_identities", joinColumns = @JoinColumn(name = "user_id"))
    private Set<ExternalIdentity> identities = new HashSet<>();

    private User(UserId id, LoginId loginId, String name, String color) {
        this.id = id;
        this.loginId = loginId;
        this.name = Guard.text(name, "이름이 필요합니다");
        this.color = Guard.text(color, "아바타 색이 필요합니다");
        this.role = Role.USER;
    }

    /** 처음 보는 사용자를 만든다 (JIT). 역할은 USER. */
    public static User create(LoginId loginId, String name, String color) {
        return new User(UserId.generate(), loginId, name, color);
    }

    public void rename(String name) {
        this.name = Guard.text(name, "이름이 필요합니다");
    }

    public void changeColor(String color) {
        this.color = Guard.text(color, "아바타 색이 필요합니다");
    }

    public void changeTags(List<String> raw) {
        List<String> normalized = UserTags.normalize(raw);
        this.tags.clear();
        this.tags.addAll(normalized);
    }

    public void linkIdentity(ExternalIdentity identity) {
        this.identities.add(Guard.required(identity, "공급자 사용자가 필요합니다"));
    }

    public void changeRole(Role role) {
        this.role = Guard.required(role, "역할이 필요합니다");
    }

    /** 대표 태그 (없으면 null) */
    public String mainTag() {
        return tags.isEmpty() ? null : tags.get(0);
    }

    public boolean isAdmin() {
        return role == Role.ADMIN;
    }
}
