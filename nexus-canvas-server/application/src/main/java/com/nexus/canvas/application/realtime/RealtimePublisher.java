package com.nexus.canvas.application.realtime;

import com.nexus.canvas.domain.identity.UserId;
import java.util.Collection;

/// 실시간 알림을 보내는 포트 (구현은 `was`, STOMP). 호출하는 쪽은 커밋이 끝난 뒤에 부른다
/// (롤백된 일이 알려지지 않게 AFTER_COMMIT 리스너에서만 쓴다).
/// 받는 사람이 접속해 있지 않으면 버려진다. 놓친 것은 REST로 다시 읽는다.
public interface RealtimePublisher {

    void sendToUser(UserId user, RealtimeEvent event);

    default void sendToUsers(Collection<UserId> users, RealtimeEvent event) {
        users.forEach(user -> sendToUser(user, event));
    }
}
