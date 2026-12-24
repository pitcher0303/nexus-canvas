package com.nexus.canvas.domain.identity;

/**
 * 사용자 역할. 서버가 정한다 (공급자의 그룹·역할 클레임은 쓰지 않는다).
 * <ul>
 *   <li>SYSTEM_ADMIN: 맨 처음 가입한 계정 하나. 역할을 바꾸거나 비활성화할 수 없다.</li>
 *   <li>ADMIN: SYSTEM_ADMIN 또는 다른 ADMIN이 지정한다.</li>
 *   <li>USER: 일반 사용자.</li>
 * </ul>
 */
public enum Role {
    SYSTEM_ADMIN,
    ADMIN,
    USER
}
