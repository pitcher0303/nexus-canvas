package com.nexus.canvas.domain.space;

/// 스페이스 안의 역할. 전역 역할(Role)과 따로이고, 멤버마다 하나를 가진다.
///
/// - MANAGER: 스페이스를 관리한다. 키 변경, 스테이지 삭제, 멤버 관리, 보관을 할 수 있다.
///   스페이스에 한 명 이상 있어야 한다.
/// - MEMBER: 노드를 쓰고 이름·설명·스테이지 편집(삭제 제외)을 할 수 있다.
///
/// 이 역할로 거부할지는 애플리케이션 서비스가 정한다. 전역 ADMIN·SYSTEM_ADMIN은 멤버가
/// 아니어도 관리할 수 있다 (Space가 전역 역할을 모르므로 서비스가 건너뛴다).
public enum SpaceRole {
    MANAGER,
    MEMBER
}
