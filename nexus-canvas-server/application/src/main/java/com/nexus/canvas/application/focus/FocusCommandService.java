package com.nexus.canvas.application.focus;

import com.nexus.canvas.application.space.SpaceAccess;
import com.nexus.canvas.domain.common.DomainException;
import com.nexus.canvas.domain.common.Guard;
import com.nexus.canvas.domain.common.Markdown;
import com.nexus.canvas.domain.focus.ChecklistDraft;
import com.nexus.canvas.domain.focus.Focus;
import com.nexus.canvas.domain.focus.FocusFactory;
import com.nexus.canvas.domain.focus.FocusId;
import com.nexus.canvas.domain.focus.FocusRepository;
import com.nexus.canvas.domain.identity.UserId;
import com.nexus.canvas.domain.work.Node;
import com.nexus.canvas.domain.work.NodeId;
import com.nexus.canvas.domain.work.NodeRepository;
import java.time.Clock;
import java.time.LocalDate;
import java.util.Collection;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/// 포커스(내 할 일)를 바꾸는 유스케이스. 본인 것만 읽고 쓴다 (남의 것이면 403).
/// 연결하는 노드는 있어야 하고, 그 노드의 스페이스에서 내가 멤버여야 한다 (제목 속 `#[NX-12](id)`도 같다).
@Service
@Transactional
@RequiredArgsConstructor
public class FocusCommandService {
    private final FocusRepository focusRepository;
    private final NodeRepository nodeRepository;
    private final SpaceAccess access;
    private final Clock clock;

    /// `end`가 시작일보다 늦지 않으면 하루짜리로 본다. 제목 속 노드 언급은 연결 노드에 더해진다.
    public record AddFocus(String title, LocalDate date, LocalDate end, Collection<NodeId> nodeIds) {
    }

    /// `duplicated`가 true면 같은 날 같은 제목의 미완료 포커스에 연결만 합친 것이다 (새로 만들지 않았다).
    public record Added(FocusView focus, boolean duplicated) {
    }

    /// 값이 null인 필드는 바꾸지 않는다.
    ///
    /// - 기간: `date`만 오면 길이를 유지하며 옮기고, `end`가 같이 오면 둘 다 바꾼다. `end`만 오면 끝만 바꾼다.
    ///   `end`가 시작일보다 늦지 않으면 하루짜리가 된다.
    /// - `nodeIds`: 연결을 이 목록으로 바꾼다. `memo`: 비어 있으면 메모를 지운다.
    /// - `checklist`: 통째로 바꾼다. 글이 빈 줄은 빠지고, 이미 있는 id는 같은 항목으로 본다.
    public record UpdateFocus(String title, Boolean done, LocalDate date, LocalDate end,
                              Collection<NodeId> nodeIds, String memo, List<ChecklistDraft> checklist) {
    }

    public Added add(UserId actor, AddFocus command) {
        Guard.required(command.date(), "날짜가 필요합니다");
        String title = Guard.text(command.title(), "제목이 필요합니다");
        Set<NodeId> links = new LinkedHashSet<>(command.nodeIds() == null ? List.of() : command.nodeIds());
        new Markdown(title).referencedNodeIds().forEach(id -> links.add(new NodeId(id)));
        requireLinkable(actor, links);

        List<Focus> sameDayOpen = focusRepository.findOpenByOwnerAndDate(actor, command.date());
        FocusFactory.AddResult result = FocusFactory.add(actor, title, command.date(), command.end(), links,
                sameDayOpen);
        Focus saved = focusRepository.save(result.focus());
        return new Added(FocusView.of(saved), result.duplicated());
    }

    public FocusView update(UserId actor, FocusId id, UpdateFocus command) {
        Focus focus = owned(actor, id);
        if (command.title() != null) {
            focus.rename(command.title());
        }
        if (command.done() != null) {
            if (command.done()) {
                focus.complete();
            } else {
                focus.reopen();
            }
        }
        if (command.date() != null && command.end() == null) {
            focus.moveTo(command.date());
        } else if (command.date() != null || command.end() != null) {
            LocalDate date = command.date() != null ? command.date() : focus.getPeriod().date();
            focus.changePeriod(date, command.end());
        }
        if (command.nodeIds() != null) {
            requireLinkable(actor, command.nodeIds());
            focus.replaceNodes(command.nodeIds());
        }
        if (command.memo() != null) {
            focus.changeMemo(command.memo());
        }
        if (command.checklist() != null) {
            focus.replaceChecklist(command.checklist());
        }
        return FocusView.of(focusRepository.save(focus));
    }

    public void delete(UserId actor, FocusId id) {
        focusRepository.delete(owned(actor, id));
    }

    /// 내 밀린 포커스(끝난 날이 오늘보다 앞선 미완료)를 오늘로 옮긴다. 기간이면 길이를 유지한다.
    /// "오늘"은 서버 시간대(Asia/Seoul)다. 옮긴 것만 돌려준다.
    public List<FocusView> overdueToToday(UserId actor) {
        LocalDate today = LocalDate.now(clock);
        return focusRepository.findOverdueByOwner(actor, today).stream()
                .map(focus -> {
                    focus.moveTo(today);
                    return FocusView.of(focusRepository.save(focus));
                })
                .toList();
    }

    private Focus owned(UserId actor, FocusId id) {
        Focus focus = focusRepository.findById(id)
                .orElseThrow(() -> new DomainException.NotFound("포커스를 찾을 수 없습니다"));
        focus.requireOwner(actor);
        return focus;
    }

    /// 연결할 노드가 있어야 하고(없으면 400), 그 스페이스의 멤버여야 한다(아니면 403).
    private void requireLinkable(UserId actor, Collection<NodeId> nodeIds) {
        for (NodeId nodeId : nodeIds) {
            Node node = nodeRepository.findById(nodeId)
                    .orElseThrow(() -> new DomainException.Invalid("연결할 노드를 찾을 수 없습니다"));
            access.requireMember(node.getSpaceId(), actor);
        }
    }
}
