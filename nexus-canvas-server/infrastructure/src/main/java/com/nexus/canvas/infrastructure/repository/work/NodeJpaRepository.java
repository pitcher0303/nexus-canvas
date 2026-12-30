package com.nexus.canvas.infrastructure.repository.work;

import com.nexus.canvas.domain.work.Node;
import com.nexus.canvas.domain.work.NodeId;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

interface NodeJpaRepository extends JpaRepository<Node, NodeId> {

    @Query("select n from Node n where n.spaceId.value = :spaceId and n.number = :number")
    Optional<Node> findByNumber(@Param("spaceId") String spaceId, @Param("number") int number);

    @Query("select n.spaceId.value from Node n where n.id.value = :id")
    Optional<String> findSpaceId(@Param("id") String id);

    /// 삭제되지 않은 노드 전부
    @Query("select n from Node n where n.spaceId.value = :spaceId and n.deletedAt is null")
    List<Node> findAllActiveBySpace(@Param("spaceId") String spaceId);

    /// 삭제된 노드까지 전부
    @Query("select n from Node n where n.spaceId.value = :spaceId")
    List<Node> findAllBySpace(@Param("spaceId") String spaceId);
}
