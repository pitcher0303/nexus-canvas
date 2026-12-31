package com.nexus.canvas.domain.messaging;

/// 메시지가 노드와 엮인 방식 (노드 활동의 `how`와 같다).
///
/// - MENTION: 본문에 `#[NX-104](id)`
/// - THREAD: 그 노드가 아닌 다른 노드의 스레드에서 이 노드를 언급
/// - LINK: "기존 노드에 연결"로 붙임
/// - ATTACH: 파일이 붙은 메시지가 이 노드와 엮임 (노드 첨부 목록의 `source: 'chat'`)
/// - ORIGIN: 이 노드를 만들게 된 메시지 (`Node.originMessageId`에서 읽는다. 색인 행은 만들지 않는다)
public enum NodeRefKind {
    MENTION,
    THREAD,
    LINK,
    ATTACH,
    ORIGIN
}
