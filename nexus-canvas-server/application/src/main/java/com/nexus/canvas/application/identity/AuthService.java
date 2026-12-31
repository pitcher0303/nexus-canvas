package com.nexus.canvas.application.identity;

import com.nexus.canvas.application.identity.LoginFailedException.Reason;
import com.nexus.canvas.domain.common.DomainException;
import com.nexus.canvas.domain.common.Guard;
import com.nexus.canvas.domain.identity.LoginId;
import com.nexus.canvas.domain.identity.User;
import com.nexus.canvas.domain.identity.UserCredential;
import com.nexus.canvas.domain.identity.UserCredentialRepository;
import com.nexus.canvas.domain.identity.UserRepository;
import jakarta.transaction.Transactional;
import lombok.AllArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Instant;
import java.util.Optional;

/// 로그인·가입 (비밀번호와 외부 계정). 세션을 만드는 것은 was의 몫이고, 여기서는 누구인지 확인하고
/// 마지막 로그인 시각을 남긴다 (domain-model 4.1). 비활성 사용자는 어떤 수단으로도 로그인하지 못한다.
@AllArgsConstructor
@Transactional
@Service
public class AuthService {
    /// bcrypt는 72바이트까지만 본다.
    private static final int MAX_PASSWORD_BYTES = 72;

    private final UserRepository userRepository;
    private final UserCredentialRepository credentialRepository;
    private final PasswordEncoder passwordEncoder;
    private final Clock clock;

    public record Register(String loginId, String email, String name, String password) {
    }

    /// 아이디·비밀번호 로그인. 실패하면 [LoginFailedException].
    public UserView loginWithPassword(String loginId, String password) {
        Guard.text(loginId, "아이디를 입력하세요");
        Guard.check(password != null && !password.isEmpty(), "비밀번호를 입력하세요");
        Account account = authenticate(loginId, password);
        account.credential().recordLogin(now());
        credentialRepository.save(account.credential());
        return UserView.of(account.user());
    }

    /// 누구나 가입한다. 이메일은 필수이고 검증하지 않는다.
    /// 사용자가 한 명도 없을 때는 가입할 수 없다 (처음 관리자 계정은 설정 코드가 있는 [SetupService]로만 만든다).
    public UserView register(Register command) {
        return registerWithPassword(command, false);
    }

    /// 맨 처음 관리자(SYSTEM_ADMIN) 계정을 만든다. 설정 코드 확인은 [SetupService]가 한다.
    UserView registerFirstAdmin(Register command) {
        return registerWithPassword(command, true);
    }

    private UserView registerWithPassword(Register command, boolean firstAdmin) {
        String password = requirePassword(command.password());
        User user = newUser(command.loginId(), command.email(), command.name(), firstAdmin);
        UserCredential credential = UserCredential.withPassword(user.getId(), passwordEncoder.encode(password));
        credential.recordLogin(now());
        userRepository.save(user);
        credentialRepository.save(credential);
        return UserView.of(user);
    }

    /// 외부 계정(issuer, subject)으로 로그인한다. 연결된 계정이 없으면 비어 있다 (선택 화면으로 보낸다).
    public Optional<UserView> loginWithIdentity(String issuer, String subject) {
        Optional<UserCredential> found = credentialRepository.findByIdentity(issuer, subject);
        if (found.isEmpty()) {
            return Optional.empty();
        }
        UserCredential credential = found.get();
        User user = userRepository.findById(credential.getUserId())
                .orElseThrow(() -> new DomainException.NotFound("사용자를 찾을 수 없습니다"));
        requireCanLogin(user);
        credential.recordLogin(now());
        credentialRepository.save(credential);
        return Optional.of(UserView.of(user));
    }

    /// 선택 화면의 "새 계정 만들기". 이름·이메일은 공급자 값을 채워 보낸 것이고, 로그인 아이디·비밀번호는 사용자가 정한다.
    /// 외부 계정으로 가입해도 아이디·비밀번호 계정을 만들고 외부 계정을 거기에 연결한다
    /// (외부 계정 없이도 로그인할 수 있게, 나중에 다른 공급자를 연결하거나 끊을 수 있게).
    public UserView registerWithIdentity(String issuer, String subject, String loginId, String email, String name,
                                         String password) {
        String checked = requirePassword(password);
        User user = newUser(loginId, email, name, false);
        UserCredential credential = UserCredential.withPassword(user.getId(), passwordEncoder.encode(checked));
        credential.linkIdentity(issuer, subject, now());
        credential.recordLogin(now());
        userRepository.save(user);
        credentialRepository.save(credential);
        return UserView.of(user);
    }

    /// 선택 화면의 "기존 계정에 연결". 그 계정의 아이디·비밀번호로 확인한 뒤 외부 계정을 붙인다.
    public UserView linkIdentity(String loginId, String password, String issuer, String subject) {
        Guard.text(loginId, "아이디를 입력하세요");
        Guard.check(password != null && !password.isEmpty(), "비밀번호를 입력하세요");
        Account account = authenticate(loginId, password);
        credentialRepository.findByIdentity(issuer, subject)
                .filter(other -> !other.getUserId().equals(account.user().getId()))
                .ifPresent(other -> {
                    throw new DomainException.Conflict("이미 다른 계정에 연결된 외부 계정입니다");
                });
        account.credential().linkIdentity(issuer, subject, now());
        account.credential().recordLogin(now());
        credentialRepository.save(account.credential());
        return UserView.of(account.user());
    }

    /// 아이디로 사용자를 찾고 비밀번호를 맞춰 본다. 비밀번호를 먼저 확인하므로 비활성 여부는 맞는 비밀번호에만 알려 준다.
    private Account authenticate(String loginIdText, String password) {
        User user = userRepository.findByLoginId(parseLoginId(loginIdText))
                .orElseThrow(() -> new LoginFailedException(Reason.UNKNOWN_LOGIN_ID));
        UserCredential credential = credentialRepository.findByUserId(user.getId())
                .filter(UserCredential::hasPassword)
                .orElseThrow(() -> new LoginFailedException(Reason.NO_PASSWORD));
        if (tooLong(password) || !passwordEncoder.matches(password, credential.getPasswordHash())) {
            throw new LoginFailedException(Reason.WRONG_PASSWORD);
        }
        requireCanLogin(user);
        return new Account(user, credential);
    }

    private static LoginId parseLoginId(String text) {
        try {
            return new LoginId(text);
        } catch (DomainException.Invalid invalid) {
            // 형식에 맞지 않는 아이디는 있을 수 없으므로 "없는 아이디"로 본다
            throw new LoginFailedException(Reason.UNKNOWN_LOGIN_ID);
        }
    }

    private static void requireCanLogin(User user) {
        if (!user.canLogin()) {
            throw new LoginFailedException(Reason.DEACTIVATED);
        }
    }

    /// 새 사용자를 만든다 (저장은 호출한 쪽). firstAdmin이면 사용자가 한 명도 없을 때만 되고 SYSTEM_ADMIN으로 정한다.
    /// 아니면 사용자가 이미 있을 때만 된다 (설정 전에 아무나 가입해 관리자가 되는 것을 막는다).
    private User newUser(String loginIdText, String email, String name, boolean firstAdmin) {
        boolean empty = userRepository.count() == 0;
        if (firstAdmin != empty) {
            throw new DomainException.Conflict(empty
                    ? "처음 관리자 계정을 먼저 만들어야 합니다" : "이미 관리자 계정이 있습니다");
        }
        LoginId loginId = new LoginId(loginIdText);
        if (userRepository.existsByLoginId(loginId)) {
            throw new DomainException.Conflict("이미 사용 중인 아이디입니다");
        }
        User user = User.register(loginId, email, name);
        if (firstAdmin) {
            user.designateSystemAdmin();
        }
        return user;
    }

    private static String requirePassword(String password) {
        Guard.check(password != null && !password.isEmpty(), "비밀번호를 입력하세요");
        Guard.check(!tooLong(password), "비밀번호는 72바이트(영문 72자, 한글 24자 안팎)까지입니다");
        return password;
    }

    private static boolean tooLong(String password) {
        return password.getBytes(StandardCharsets.UTF_8).length > MAX_PASSWORD_BYTES;
    }

    private Instant now() {
        return clock.instant();
    }

    private record Account(User user, UserCredential credential) {
    }
}
