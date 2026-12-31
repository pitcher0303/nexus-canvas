package com.nexus.canvas.domain.messaging;

/// 시스템 메시지의 세부 종류 ([MessageKind#SYSTEM]일 때만). 웹이 종류별로 다르게 보이거나 거를 때 쓴다.
/// 문장은 남길 때 서버가 만들어 본문에 저장한다 (종류는 문장을 대신하지 않는다).
///
/// - MEMBER_JOINED: 들어옴·초대
/// - MEMBER_LEFT: 나감·내보냄
/// - THREAD_CLOSED / THREAD_REOPENED: 스레드 종료·다시 열림
/// - NODE_CREATED: 이 방의 메시지로 노드를 만듦
public enum SystemMessageType {
    MEMBER_JOINED,
    MEMBER_LEFT,
    THREAD_CLOSED,
    THREAD_REOPENED,
    NODE_CREATED
}
