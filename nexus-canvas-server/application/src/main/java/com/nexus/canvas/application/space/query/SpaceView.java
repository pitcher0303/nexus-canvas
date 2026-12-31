package com.nexus.canvas.application.space.query;

import com.nexus.canvas.domain.space.SpaceId;
import com.nexus.canvas.domain.space.SpaceKey;
import java.util.List;

/// 스페이스 한 줄. pinned는 "나"의 즐겨찾기(SpacePreference)이고, 행이 없으면 false다.
/// stages는 스테이지 순서대로다. openToAll은 전체 공개(모든 사용자가 멤버) 스페이스다.
public record SpaceView(
        SpaceId id,
        SpaceKey key,
        String name,
        String desc,
        List<SpaceMemberView> members,
        List<StageView> stages,
        boolean pinned,
        boolean archived,
        boolean openToAll) {
}
