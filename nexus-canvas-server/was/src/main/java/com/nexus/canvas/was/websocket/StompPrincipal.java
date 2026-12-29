package com.nexus.canvas.was.websocket;

import java.security.Principal;

/// STOMP 연결의 사용자. `name`이 사용자 ID라서 `convertAndSendToUser(사용자 ID, …)`가 이 연결을 찾는다.
public record StompPrincipal(String name) implements Principal {

    @Override
    public String getName() {
        return name;
    }
}
