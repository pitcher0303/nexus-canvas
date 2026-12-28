package com.nexus.canvas.domain.messaging;

/// 대화방 종류.
///
/// - SELF: 나와의 대화 (사용자마다 하나)
/// - DM: 두 사람의 대화 (같은 두 사람 방은 하나)
/// - GROUP: 이름 있는 개인 그룹 대화
/// - CHANNEL: 스페이스 안의 채널 (`#KEY-general` 포함)
/// - THREAD: 노드 하나의 스레드
public enum ChannelType {
    SELF,
    DM,
    GROUP,
    CHANNEL,
    THREAD
}
