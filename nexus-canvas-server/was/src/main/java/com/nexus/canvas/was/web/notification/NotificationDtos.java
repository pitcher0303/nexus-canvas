package com.nexus.canvas.was.web.notification;

import com.nexus.canvas.application.notification.NotificationView;
import com.nexus.canvas.domain.common.DomainException;
import com.nexus.canvas.domain.common.Guard;
import com.nexus.canvas.domain.notification.NotificationSettings;
import io.swagger.v3.oas.annotations.media.Schema;
import java.time.Instant;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.List;

/// 알림·알림 설정 API의 요청·응답 모양. 종류·대상 종류는 enum 이름(대문자) 그대로다.
public final class NotificationDtos {
    private static final DateTimeFormatter QUIET_TIME = DateTimeFormatter.ofPattern("HH:mm");

    private NotificationDtos() {
    }

    /// 알림을 누르면 가는 곳. `kind`: ROOM(id = 방) · THREAD(id = 스레드가 달린 노드) · NODE(id = 노드)
    @Schema(description = "알림 이동 대상")
    public record TargetResponse(
            @Schema(description = "대상 종류 (ROOM, THREAD, NODE)") String kind,
            @Schema(description = "대상 ID (ROOM=방 ID, THREAD=스레드 노드 ID, NODE=노드 ID)") String id
    ) {
    }

    /// `type`: MENTION · THREAD · NODE · ASSIGN · DUE
    @Schema(description = "알림 응답")
    public record NotificationResponse(
            String id,
            @Schema(description = "알림 종류 (MENTION, THREAD, NODE, ASSIGN, DUE)") String type,
            @Schema(description = "알림 문장") String text,
            @Schema(description = "생성 시각") Instant at,
            @Schema(description = "읽음 여부") boolean read,
            TargetResponse target
    ) {

        public static NotificationResponse from(NotificationView view) {
            return new NotificationResponse(view.id().value(), view.type().name(), view.text(), view.at(),
                    view.read(), new TargetResponse(view.target().kind().name(), view.target().id()));
        }

        static List<NotificationResponse> from(List<NotificationView> views) {
            return views.stream().map(NotificationResponse::from).toList();
        }
    }

    /// 내 알림 설정 저장 요청 (`PUT /api/me/notification-preferences`). 통째로 교체한다.
    @Schema(description = "알림 설정 저장 요청")
    public record NotificationPreferenceRequest(
            @Schema(description = "브라우저 알림(소리·팝업) 사용 여부") Boolean browser,
            @Schema(description = "중요 알림(멘션·할당·마감) 메일 수신 여부") Boolean mail,
            @Schema(description = "노드 상태 변경 알림 수신 여부") Boolean nodeStatus,
            @Schema(description = "채널 모든 메시지 알림 여부") Boolean channelAll,
            @Schema(description = "1:1·그룹 대화 새 메시지 알림 여부") Boolean direct,
            @Schema(description = "방해 금지 시간 사용 여부") Boolean quiet,
            @Schema(description = "방해 금지 시작 시각 (HH:mm, Asia/Seoul)", example = "22:00") String quietFrom,
            @Schema(description = "방해 금지 종료 시각 (HH:mm, Asia/Seoul)", example = "08:00") String quietTo
    ) {

        NotificationSettings toSettings() {
            return new NotificationSettings(
                    Guard.required(browser, "브라우저 알림 설정이 필요합니다"),
                    Guard.required(mail, "메일 알림 설정이 필요합니다"),
                    Guard.required(nodeStatus, "노드 상태 알림 설정이 필요합니다"),
                    Guard.required(channelAll, "채널 알림 설정이 필요합니다"),
                    Guard.required(direct, "개인·그룹 대화 알림 설정이 필요합니다"),
                    Guard.required(quiet, "방해 금지 설정이 필요합니다"),
                    parseTime(quietFrom),
                    parseTime(quietTo));
        }

        private static LocalTime parseTime(String value) {
            if (value == null || value.isBlank()) {
                return null;
            }
            try {
                return LocalTime.parse(value.trim(), QUIET_TIME);
            } catch (DateTimeParseException e) {
                throw new DomainException.Invalid("방해 금지 시간은 HH:mm 형식이어야 합니다");
            }
        }
    }

    /// 내 알림 설정 응답. `quietFrom`·`quietTo`는 `HH:mm`(Asia/Seoul) 형식이다.
    @Schema(description = "알림 설정 응답")
    public record NotificationPreferenceResponse(
            @Schema(description = "브라우저 알림(소리·팝업) 사용 여부") boolean browser,
            @Schema(description = "중요 알림(멘션·할당·마감) 메일 수신 여부") boolean mail,
            @Schema(description = "노드 상태 변경 알림 수신 여부") boolean nodeStatus,
            @Schema(description = "채널 모든 메시지 알림 여부") boolean channelAll,
            @Schema(description = "1:1·그룹 대화 새 메시지 알림 여부") boolean direct,
            @Schema(description = "방해 금지 시간 사용 여부") boolean quiet,
            @Schema(description = "방해 금지 시작 시각 (HH:mm, Asia/Seoul)", example = "22:00") String quietFrom,
            @Schema(description = "방해 금지 종료 시각 (HH:mm, Asia/Seoul)", example = "08:00") String quietTo
    ) {

        static NotificationPreferenceResponse from(NotificationSettings settings) {
            return new NotificationPreferenceResponse(
                    settings.browser(),
                    settings.mail(),
                    settings.nodeStatus(),
                    settings.channelAll(),
                    settings.direct(),
                    settings.quiet(),
                    settings.quietFrom().format(QUIET_TIME),
                    settings.quietTo().format(QUIET_TIME));
        }
    }
}
