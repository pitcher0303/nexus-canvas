package com.nexus.canvas.application.messaging;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.nexus.canvas.application.messaging.query.ChatQueryRepository;
import com.nexus.canvas.application.space.SpaceAccess;
import com.nexus.canvas.domain.common.DomainException;
import com.nexus.canvas.domain.file.StoredFileRepository;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.identity.UserRepository;
import com.nexus.canvas.domain.messaging.Channel;
import com.nexus.canvas.domain.messaging.ChannelMember;
import com.nexus.canvas.domain.messaging.ChannelMemberRepository;
import com.nexus.canvas.domain.messaging.ChannelRepository;
import com.nexus.canvas.domain.messaging.Message;
import com.nexus.canvas.domain.messaging.MessageRepository;
import com.nexus.canvas.domain.space.SpaceId;
import com.nexus.canvas.domain.space.SpaceRepository;
import com.nexus.canvas.domain.work.NodeId;
import com.nexus.canvas.domain.work.NodeRepository;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

/// 방 멤버 확인, 닫힌 스레드, 남의 메시지 삭제처럼 서비스가 맡은 권한 검사만 확인한다.
class MessageServiceTest {
    private final UserId me = new UserId("u1");
    private final UserId other = new UserId("u2");
    private final Instant now = Instant.EPOCH;

    private final ChannelRepository channelRepository = mock(ChannelRepository.class);
    private final ChannelMemberRepository channelMemberRepository = mock(ChannelMemberRepository.class);
    private final MessageRepository messageRepository = mock(MessageRepository.class);
    private MessageService service;

    @BeforeEach
    void setUp() {
        ChatAccess access = new ChatAccess(channelRepository, channelMemberRepository,
                mock(SpaceRepository.class), mock(NodeRepository.class));
        service = new MessageService(messageRepository, channelMemberRepository, mock(StoredFileRepository.class),
                mock(NodeRepository.class), mock(ChatQueryRepository.class), access,
                new SpaceAccess(mock(SpaceRepository.class), mock(UserRepository.class)),
                Clock.fixed(now, ZoneOffset.UTC));
    }

    private void joined(Channel channel, UserId user) {
        when(channelRepository.findById(channel.getId())).thenReturn(Optional.of(channel));
        when(channelMemberRepository.findByChannelAndUser(channel.getId(), user)).thenReturn(
                Optional.of(ChannelMember.join(channel.getId(), user, user, now, false)));
    }

    @Test
    void 멤버가_아니면_메시지를_쓸_수_없다() {
        Channel channel = Channel.group("그룹");
        when(channelRepository.findById(channel.getId())).thenReturn(Optional.of(channel));
        when(channelMemberRepository.findByChannelAndUser(any(), any())).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.post(me, channel.getId(),
                new MessageService.PostMessage("안녕", null, null, List.of())))
                .isInstanceOf(DomainException.Forbidden.class);
    }

    @Test
    void 닫힌_스레드에는_메시지를_쓸_수_없다() {
        Channel thread = Channel.thread(new SpaceId("s1"), new NodeId("n1"));
        thread.close(me, now);
        joined(thread, me);

        assertThatThrownBy(() -> service.post(me, thread.getId(),
                new MessageService.PostMessage("안녕", null, null, List.of())))
                .isInstanceOf(DomainException.Conflict.class);
    }

    @Test
    void 남의_메시지는_지울_수_없다() {
        Channel channel = Channel.group("그룹");
        Message message = Message.post(channel, me, "안녕", List.of(), null, null, now);
        when(messageRepository.findById(message.getId())).thenReturn(Optional.of(message));

        assertThatThrownBy(() -> service.delete(other, message.getId()))
                .isInstanceOf(DomainException.Forbidden.class);
    }
}
