package com.nexus.canvas.infrastructure.repository.work;

import com.nexus.canvas.domain.space.SpaceId;
import com.nexus.canvas.domain.work.Node;
import com.nexus.canvas.domain.work.NodeId;
import com.nexus.canvas.domain.work.NodeRepository;
import com.nexus.canvas.domain.work.NodeSequence;
import lombok.AllArgsConstructor;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@AllArgsConstructor
@Repository
public class NodeRepositoryImpl implements NodeRepository {
    private final NodeJpaRepository nodeJpaRepository;
    private final NodeSequenceJpaRepository nodeSequenceJpaRepository;

    @Override
    public Node save(Node node) {
        return nodeJpaRepository.save(node);
    }

    @Override
    public List<Node> saveAll(Collection<Node> nodes) {
        return nodeJpaRepository.saveAll(nodes);
    }

    @Override
    public Optional<Node> findById(NodeId id) {
        return nodeJpaRepository.findById(id);
    }

    @Override
    public Optional<SpaceId> findSpaceId(NodeId id) {
        return nodeJpaRepository.findSpaceId(id.value()).map(SpaceId::new);
    }

    @Override
    public List<Node> findAllByIds(Collection<NodeId> ids) {
        return nodeJpaRepository.findAllById(ids);
    }

    @Override
    public Optional<Node> findByNumber(SpaceId spaceId, int number) {
        return nodeJpaRepository.findByNumber(spaceId.value(), number);
    }

    @Override
    public List<Node> findAllActiveBySpace(SpaceId spaceId) {
        return nodeJpaRepository.findAllActiveBySpace(spaceId.value());
    }

    @Override
    public List<Node> findAllBySpace(SpaceId spaceId) {
        return nodeJpaRepository.findAllBySpace(spaceId.value());
    }

    /// 스페이스를 만들 때 NodeSequence도 같이 만들어 두는 것이 원칙이다. 행이 없으면 여기서 만든다
    /// (동시에 처음 만들면 한쪽이 유일 키 충돌로 실패하고, 호출하는 쪽이 다시 시도한다).
    @Override
    public NodeSequence lockSequence(SpaceId spaceId) {
        return nodeSequenceJpaRepository.findForUpdate(spaceId.value())
                .orElseGet(() -> nodeSequenceJpaRepository.save(NodeSequence.startFor(spaceId)));
    }
}
