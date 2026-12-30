package com.nexus.canvas.application.identity;

import com.nexus.canvas.domain.common.DomainException;
import com.nexus.canvas.domain.identity.UserRepository;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.event.ContextRefreshedEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;

/// 처음 실행: 사용자가 한 명도 없으면 관리자 계정을 만드는 화면을 연다.
/// 서버에 붙어 있는 사람만 관리자가 되도록, 시작할 때 일회용 설정 코드를 로그에 찍고 그 코드를 받아야 만든다.
@Slf4j
@Service
@RequiredArgsConstructor
public class SetupService {
    private static final String ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private final UserRepository userRepository;
    private final AuthService authService;
    private volatile String code;

    public boolean needsSetup() {
        return userRepository.count() == 0;
    }

    @EventListener(ContextRefreshedEvent.class)
    void onStart() {
        if (needsSetup() && code == null) {
            code = newCode();
            log.warn("처음 실행입니다. 웹앱의 관리자 계정 만들기 화면에 이 설정 코드를 넣으세요: {}", code);
        }
    }

    /// 코드가 맞으면 SYSTEM_ADMIN 계정을 만든다. 이미 사용자가 있으면 409, 코드가 틀리면 403.
    public synchronized UserView createFirstAdmin(String setupCode, AuthService.Register command) {
        if (!needsSetup()) {
            throw new DomainException.Conflict("이미 관리자 계정이 있습니다");
        }
        if (code == null || setupCode == null || !MessageDigest.isEqual(
                code.getBytes(StandardCharsets.UTF_8), setupCode.trim().toUpperCase().getBytes(StandardCharsets.UTF_8))) {
            throw new DomainException.Forbidden("설정 코드가 맞지 않습니다. 서버 로그에서 확인하세요");
        }
        UserView admin = authService.registerFirstAdmin(command);
        code = null;
        return admin;
    }

    private static String newCode() {
        SecureRandom random = new SecureRandom();
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < 8; i++) {
            sb.append(ALPHABET.charAt(random.nextInt(ALPHABET.length())));
        }
        return sb.toString();
    }
}
