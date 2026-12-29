package com.nexus.canvas.was.websocket;

import lombok.AllArgsConstructor;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.NonNull;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.simp.config.ChannelRegistration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;
import org.springframework.web.socket.config.annotation.WebSocketTransportRegistration;

/// STOMP 설정. 서버는 **알려 주기만** 하고 쓰기는 REST로 하므로 클라이언트가 보내는 목적지(`/app`)는 쓰지 않는다.
///
/// - 연결: `ws://호스트/ws/nexus`. 연결할 때(CONNECT) 누구인지 정한다 ([StompAuthenticationInterceptor]).
/// - 구독: `/user/queue/events` 하나. 서버가 받는 사람마다 `{type, payload}`를 보낸다 ([StompRealtimePublisher]).
/// - 브로커는 메모리 브로커라 서버가 한 대일 때만 맞다. 여러 대가 되면 외부 브로커(릴레이)로 바꾼다.
/// - 다른 출처(개발 서버 `:5173`)에서 직접 연결하려면 `nexus.websocket.allowed-origin-patterns`에 출처를 넣는다
///   (기본 `http://localhost:*`). 같은 출처로 프록시하면 필요 없다.
@Configuration
@EnableWebSocketMessageBroker
@RequiredArgsConstructor
public class WebSocketConfiguration implements WebSocketMessageBrokerConfigurer {
    public static final String ENDPOINT = "/ws/nexus";
    /// 사용자별 큐. 클라이언트는 `/user` 접두사를 붙여 구독하고, 서버는 `convertAndSendToUser`로 이 목적지에 보낸다.
    public static final String USER_EVENTS = "/queue/events";
    public static final String USER_EVENTS_SUBSCRIPTION = "/user" + USER_EVENTS;

    private final StompAuthenticationInterceptor authenticationInterceptor;

    @Value("${nexus.websocket.allowed-origin-patterns:http://localhost:*}")
    private String[] allowedOriginPatterns;

    @Override
    public void registerStompEndpoints(@NonNull StompEndpointRegistry registry) {
        registry.addEndpoint(ENDPOINT).setAllowedOriginPatterns(allowedOriginPatterns);
    }

    @Override
    public void configureMessageBroker(@NonNull MessageBrokerRegistry registry) {
        registry.setApplicationDestinationPrefixes("/app");
        registry.enableSimpleBroker("/queue");
    }

    @Override
    public void configureClientInboundChannel(@NonNull ChannelRegistration registration) {
        registration.interceptors(authenticationInterceptor);
    }

    @Override
    public void configureWebSocketTransport(@NonNull WebSocketTransportRegistration registry) {
        registry.setMessageSizeLimit(1024 * 1024);
        registry.setTimeToFirstMessage(30 * 1000);
    }
}
