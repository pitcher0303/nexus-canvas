package com.nexus.canvas.application.identity;

import com.nexus.canvas.domain.common.Guard;
import com.nexus.canvas.domain.identity.User;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.identity.UserRepository;
import java.util.Collection;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/// 사용자가 있고 활성인지 확인한다 (멤버·담당자로 넣기 전에). 아니면 400.
@Component
@RequiredArgsConstructor
public class ActiveUsers {
    private final UserRepository userRepository;

    /// 중복은 하나로 보고, 하나라도 없거나 비활성이면 400.
    public void require(Collection<UserId> ids) {
        List<UserId> distinct = ids.stream().distinct().toList();
        if (distinct.isEmpty()) {
            return;
        }
        List<User> found = userRepository.findAllByIds(distinct);
        Guard.check(found.size() == distinct.size() && found.stream().allMatch(User::isActive),
                "없거나 비활성인 사용자가 있습니다");
    }
}
