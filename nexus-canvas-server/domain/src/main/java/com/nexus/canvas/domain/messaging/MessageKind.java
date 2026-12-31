package com.nexus.canvas.domain.messaging;

/// 메시지 종류.
///
/// - USER: 사람이 쓴 글 (작성자 = 쓴 사람)
/// - SYSTEM: 서버가 남긴 한 줄 (들어옴·나감, 스레드 종료, 메시지로 노드 만들기 등). 작성자 = 그 일을 한 사람
///   (예전 시스템 메시지는 없을 수 있다). 세부 종류는 [SystemMessageType]
///
/// 작성자가 null인지로 시스템 메시지를 가리지 않는다 (시스템 메시지에도 행동한 사람을 남기려고).
public enum MessageKind {
    USER,
    SYSTEM
}
