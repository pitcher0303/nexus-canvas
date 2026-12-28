package com.nexus.canvas.application.messaging;

import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.messaging.Channel;
import com.nexus.canvas.domain.messaging.ChannelRepository;
import com.nexus.canvas.domain.messaging.Message;
import com.nexus.canvas.domain.messaging.MessageEvent;
import com.nexus.canvas.domain.messaging.MessageId;
import com.nexus.canvas.domain.messaging.MessageIndexRepository;
import com.nexus.canvas.domain.messaging.MessageMention;
import com.nexus.canvas.domain.messaging.MessageNodeRef;
import com.nexus.canvas.domain.messaging.MessageRepository;
import com.nexus.canvas.domain.messaging.NodeRefKind;
import com.nexus.canvas.domain.work.NodeId;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

/// 메시지 색인 리스너. [MessageEvent]를 받아 노드 연결 색인([MessageNodeRef])과 멘션 색인([MessageMention])을
/// 메시지에서 다시 만들고, 메시지를 지우면 뺀다. 노드 활동의 대화 항목과 노드 첨부의 대화 파일이 이 색인을 읽는다.
/// 메시지와 같이 커밋되도록 BEFORE_COMMIT으로 받는다.
///
/// 연결 방식: 그 노드의 스레드 안에서 그 노드를 언급한 것은 뺀다. 다른 노드의 스레드에서 언급하면 THREAD,
/// 일반 방에서 언급하면 MENTION. 연결(LINK)한 노드는 LINK. 파일이 붙은 메시지는 언급·연결한 노드와
/// (스레드면) 그 스레드의 노드에 ATTACH를 더한다.
@Component
@RequiredArgsConstructor
class MessageIndexListener {

    private final MessageRepository messages;
    private final ChannelRepository channels;
    private final MessageIndexRepository index;

    @TransactionalEventListener(phase = TransactionPhase.BEFORE_COMMIT)
    void on(MessageEvent event) {
        switch (event) {
            case MessageEvent.Posted e -> rebuild(e.messageId());
            case MessageEvent.LinksReplaced e -> rebuild(e.messageId());
            case MessageEvent.Deleted e -> index.deleteByMessage(e.messageId());
        }
    }

    private void rebuild(MessageId messageId) {
        Message message = messages.findById(messageId).orElse(null);
        Channel channel = message == null ? null : channels.findById(message.getChannelId()).orElse(null);
        if (message == null || channel == null || message.isDeleted()) {
            return;
        }
        NodeId own = channel.isThread() ? channel.getNodeId() : null;
        Map<String, MessageNodeRef> refs = new LinkedHashMap<>();
        Set<NodeId> related = new LinkedHashSet<>();
        for (String value : message.markdown().referencedNodeIds()) {
            NodeId node = new NodeId(value);
            related.add(node);
            if (!node.equals(own)) {
                add(refs, message, node, own != null ? NodeRefKind.THREAD : NodeRefKind.MENTION);
            }
        }
        for (NodeId node : message.getLinkedNodeIds()) {
            related.add(node);
            add(refs, message, node, NodeRefKind.LINK);
        }
        if (!message.getFiles().isEmpty()) {
            if (own != null) {
                related.add(own);
            }
            related.forEach(node -> add(refs, message, node, NodeRefKind.ATTACH));
        }
        index.replaceNodeRefs(messageId, new ArrayList<>(refs.values()));
        index.replaceMentions(messageId, mentionsOf(message));
    }

    private void add(Map<String, MessageNodeRef> refs, Message message, NodeId node, NodeRefKind kind) {
        refs.putIfAbsent(node.value() + ":" + kind,
                MessageNodeRef.of(message.getId(), message.getChannelId(), node, kind));
    }

    private List<MessageMention> mentionsOf(Message message) {
        return message.markdown().mentionedUserIds().stream()
                .map(value -> MessageMention.of(message.getId(), new UserId(value)))
                .toList();
    }
}
