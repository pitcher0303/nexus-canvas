package com.nexus.canvas.application.work;

import com.nexus.canvas.domain.identity.User;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.identity.UserRepository;
import com.nexus.canvas.domain.space.SpaceRepository;
import com.nexus.canvas.domain.space.Stage;
import com.nexus.canvas.domain.space.StageId;
import com.nexus.canvas.domain.work.NodeActivity;
import com.nexus.canvas.domain.work.NodeActivityRepository;
import com.nexus.canvas.domain.work.NodeEvent;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import java.util.List;

/// 노드 활동 리스너. [NodeEvent]를 받아 시스템 활동([NodeActivity])을 문장으로 남긴다.
///
/// - 노드 변경과 같이 커밋되거나 같이 롤백되도록 BEFORE_COMMIT으로 받는다.
/// - 문장은 남기는 때의 스테이지·사용자 이름으로 만들어 저장한다. 이름이 나중에 바뀌어도 기록은 그대로다.
/// - `Completed`·`Reopened`는 여기서 남기지 않는다 (상태 변화는 `StageChanged`로 이미 남는다).
/// - 첨부 이벤트(`FileAttached`·`FileDetached`·`FileHidden`)는 이벤트에 담긴 파일 이름으로 남긴다.
@Component
@RequiredArgsConstructor
class NodeActivityListener {

    private static final String UNKNOWN_STAGE = "삭제된 스테이지";
    private static final String UNKNOWN_USER = "알 수 없는 사용자";

    private final NodeActivityRepository activities;
    private final SpaceRepository spaces;
    private final UserRepository users;

    @TransactionalEventListener(phase = TransactionPhase.BEFORE_COMMIT)
    void on(NodeEvent event) {
        switch (event) {
            case NodeEvent.StageChanged e -> record(e, stageChangedText(e));
            case NodeEvent.Assigned e -> record(e, e.to() == null ? "담당자를 비웠습니다"
                    : "담당자를 " + userName(e.to()) + "님으로 바꿨습니다");
            case NodeEvent.Deleted e -> record(e, "노드를 삭제했습니다");
            case NodeEvent.Restored e -> record(e, "노드를 되살렸습니다");
            case NodeEvent.FileAttached e -> record(e, "파일 첨부: " + e.fileName());
            case NodeEvent.FileDetached e -> record(e, "첨부 파일 삭제: " + e.fileName());
            case NodeEvent.FileHidden e -> record(e, "대화 첨부 파일을 노드에서 뺌: " + e.fileName());
            case NodeEvent.Completed e -> {
            }
            case NodeEvent.Reopened e -> {
            }
        }
    }

    private void record(NodeEvent event, String text) {
        activities.save(NodeActivity.system(event.nodeId(), event.actor(), event.occurredAt(), text));
    }

    private String stageChangedText(NodeEvent.StageChanged event) {
        return "상태를 " + stageName(event, event.from()) + " → " + stageName(event, event.to()) + "(으)로 바꿨습니다";
    }

    private String stageName(NodeEvent.StageChanged event, StageId stageId) {
        return spaces.findById(event.spaceId())
                .flatMap(space -> space.findStage(stageId))
                .map(Stage::getName)
                .orElse(UNKNOWN_STAGE);
    }

    private String userName(UserId userId) {
        List<User> found = users.findAllByIds(List.of(userId));
        return found.isEmpty() ? UNKNOWN_USER : found.getFirst().getName();
    }
}
