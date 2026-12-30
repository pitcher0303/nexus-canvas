package com.nexus.canvas.was.websocket;

import com.nexus.canvas.domain.identity.User;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.identity.UserRepository;
import com.nexus.canvas.was.security.AuthenticatedUser;
import java.security.Principal;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.NonNull;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.MessageDeliveryException;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;

/// STOMP 연결·구독 검사.
///
/// - CONNECT: 누구인지 정한다. 로그인한 HTTP 세션이 있으면(핸드셰이크에 실린 `Authentication`) 그 사용자를 쓴다.
///   `local` 프로파일에서는 브라우저가 핸드셰이크에 헤더를 못 붙이므로 CONNECT 프레임의 `X-User-Id`로 정한다.
///   누구인지 못 정하거나 없는·비활성 사용자면 연결을 거부한다.
/// - SUBSCRIBE: `/user/queue/events` 하나만 허용한다 (남의 큐나 임의 목적지는 구독하지 못한다).
///   사용자별 큐는 서버가 받는 사람을 정해서 보내므로 방 단위 구독 권한 검사가 필요 없다.
@Component
@RequiredArgsConstructor
public class StompAuthenticationInterceptor implements ChannelInterceptor {
    public static final String LOCAL_USER_HEADER = "X-User-Id";

    private final UserRepository userRepository;
    private final Environment environment;

    @Override
    public Message<?> preSend(@NonNull Message<?> message, @NonNull MessageChannel channel) {
        StompHeaderAccessor accessor = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
        if (accessor == null) {
            return message;
        }
        if (StompCommand.CONNECT.equals(accessor.getCommand())) {
            accessor.setUser(authenticate(accessor));
        } else if (StompCommand.SUBSCRIBE.equals(accessor.getCommand())
                && !WebSocketConfiguration.USER_EVENTS_SUBSCRIPTION.equals(accessor.getDestination())) {
            throw new MessageDeliveryException("구독할 수 없는 목적지입니다");
        }
        return message;
    }

    private Principal authenticate(StompHeaderAccessor accessor) {
        UserId userId = fromSession(accessor.getUser());
        if (userId == null && environment.acceptsProfiles(Profiles.of("local"))) {
            String header = accessor.getFirstNativeHeader(LOCAL_USER_HEADER);
            userId = header == null || header.isBlank() ? null : new UserId(header.trim());
        }
        if (userId == null) {
            throw new MessageDeliveryException("로그인이 필요합니다");
        }
        userRepository.findById(userId).filter(User::isActive)
                .orElseThrow(() -> new MessageDeliveryException("연결할 수 없는 사용자입니다"));
        return new StompPrincipal(userId.value());
    }

    private UserId fromSession(Principal principal) {
        if (principal instanceof Authentication authentication
                && authentication.getPrincipal() instanceof AuthenticatedUser(UserId userId)) {
            return userId;
        }
        return null;
    }
}
