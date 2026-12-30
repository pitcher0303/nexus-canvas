package com.nexus.canvas.domain.work;

import java.util.List;

/// NodeTree가 돌려주는 결과. 바뀐 노드를 한 번에 저장하고, 이벤트와 응답을 만드는 데 쓴다.
/// 모든 목록은 중복이 없고 바뀐 순서를 유지한다.
///
/// - updated: 바뀐 노드 전부 (새로 만든 노드, 삭제·되살린 노드 포함). 이것을 그대로 저장한다.
/// - created: 새로 만든 노드
/// - reopened: 완료에서 열린 상태로 돌아간 노드. 변경한 노드 자신과 다시 열린 상위가 모두 들어간다
///   (API 응답의 reopened는 서비스가 변경한 노드 자신을 빼고 만든다)
/// - completed: 열린 상태에서 완료가 된 노드
/// - deleted: 삭제한 노드, restored: 되살린 노드
/// - events: 일어난 일 ([NodeEvent]). 서비스가 저장한 뒤 이 목록을 그대로 발행한다 (노드 활동 기록 등)
public record NodeGraphChange(
        List<Node> updated,
        List<Node> created,
        List<Node> reopened,
        List<Node> completed,
        List<Node> deleted,
        List<Node> restored,
        List<NodeEvent> events) {

    public static NodeGraphChange none() {
        return new NodeGraphChange(List.of(), List.of(), List.of(), List.of(), List.of(), List.of(), List.of());
    }

    public boolean isEmpty() {
        return updated.isEmpty();
    }
}
