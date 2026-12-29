package com.nexus.canvas.domain.work;

/// 스프린트를 지울 때 그 스프린트에 속한 노드(시작일 기준)를 어떻게 처리할지.
///
/// - KEEP: 노드 기간을 그대로 둔다.
/// - NEXT: 다음 스프린트 시작일로 길이를 유지하며 옮긴다 (하위는 따로 옮기지 않는다). 다음 스프린트가 없으면 그대로 둔다.
/// - BACKLOG: 노드의 시작·마감 기간을 비운다.
public enum SprintRemovalMode {
    KEEP,
    NEXT,
    BACKLOG
}
