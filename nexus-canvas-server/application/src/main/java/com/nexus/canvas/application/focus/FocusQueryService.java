package com.nexus.canvas.application.focus;

import com.nexus.canvas.domain.focus.FocusRepository;
import com.nexus.canvas.domain.identity.UserId;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/// 포커스를 읽는 유스케이스. 내 것만 읽는다. 조인이 없어서 애그리거트를 그대로 View로 바꾼다.
@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class FocusQueryService {
    private final FocusRepository focusRepository;

    /// 내 포커스 전부 (날짜순)
    public List<FocusView> myFocuses(UserId me) {
        return focusRepository.findAllByOwner(me).stream().map(FocusView::of).toList();
    }
}
