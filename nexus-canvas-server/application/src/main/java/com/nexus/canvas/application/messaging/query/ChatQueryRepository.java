package com.nexus.canvas.application.messaging.query;

import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.messaging.ChannelId;
import java.util.List;
import org.springframework.data.domain.Slice;

/// 채팅 화면 조회 포트 (구현은 infrastructure, QueryDSL). 읽기 전용이고 엔티티가 아니라 View를 돌려준다.
public interface ChatQueryRepository {

    /// 내가 멤버인 방 전부 (숨긴 방 포함, hidden으로 구분). 삭제된 노드의 스레드는 뺀다.
    List<ChannelView> findChannels(UserId me);

    /// 방의 메시지를 최신부터 size개 읽는다. before가 있으면 그 메시지보다 오래된 것만 (처음이면 null).
    /// Slice는 전체 개수를 세지 않고 더 오래된 것이 있는지(hasNext)만 알려 준다.
    /// 한 쪽 안의 메시지는 오래된 순으로 정렬해 돌려준다.
    Slice<MessageView> findMessages(ChannelId channelId, MessageCursor before, int size);

    /// 내가 속한 방에서 본문에 keyword가 들어간 메시지 (대소문자 무시, 최신순, 최대 limit개).
    List<MessageView> searchMessages(UserId me, String keyword, int limit);
}
