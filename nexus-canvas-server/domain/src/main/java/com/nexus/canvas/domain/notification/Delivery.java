package com.nexus.canvas.domain.notification;

/// 알림 하나를 어떻게 전할지 정한 결과.
///
/// - inbox: 알림함에 넣는다 (false면 알림을 만들지 않는다)
/// - signal: 브라우저 소리·팝업 신호를 보낸다
/// - mail: 메일로도 보낸다
public record Delivery(boolean inbox, boolean signal, boolean mail) {

    public static final Delivery NONE = new Delivery(false, false, false);
}
