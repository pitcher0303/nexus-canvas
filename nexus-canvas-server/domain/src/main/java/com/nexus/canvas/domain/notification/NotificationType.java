package com.nexus.canvas.domain.notification;

/// 알림 종류 (프론트 `NotificationType`과 같다).
///
/// - MENTION: 메시지에서 나를 멘션
/// - THREAD: 내가 쓴 적 있는 스레드에 새 글
/// - NODE: 내가 맡거나 참여한 노드의 상태 변경
/// - ASSIGN: 노드의 새 담당자가 됨
/// - DUE: 담당 노드의 마감 임박
public enum NotificationType {
    MENTION,
    THREAD,
    NODE,
    ASSIGN,
    DUE;

    /// 메일로도 보내는 "중요 알림" (멘션·할당·마감)
    public boolean isImportant() {
        return this == MENTION || this == ASSIGN || this == DUE;
    }
}
