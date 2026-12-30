package com.nexus.canvas.application.presence;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;

/// 만료된 접속 표시를 주기적으로 지우고 알린다 (`nexus.presence.sweep-interval`, 기본 10초).
/// 창을 닫지 못하고 사라진 클라이언트의 표시가 영원히 남지 않게 한다.
@Slf4j
@Configuration(proxyBeanMethods = false)
@EnableScheduling
@RequiredArgsConstructor
class PresenceSweeper {
    private final PresenceService presence;

    @Scheduled(fixedDelayString = "${nexus.presence.sweep-interval:10s}")
    void sweep() {
        try {
            presence.expire();
        } catch (RuntimeException e) {
            log.warn("접속 표시 만료 정리에 실패했습니다", e);
        }
    }
}
