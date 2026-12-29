package com.nexus.canvas.infrastructure.repository.messaging;

import com.nexus.canvas.domain.messaging.Message;
import com.nexus.canvas.domain.messaging.MessageId;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

interface MessageJpaRepository extends JpaRepository<Message, MessageId> {

    @Query("select m from Message m where m.channelId.value = :channelId order by m.at")
    List<Message> findAllByChannel(@Param("channelId") String channelId);

    @Query("select distinct m.channelId.value from Message m join m.files f "
            + "where f.fileId.value = :fileId and m.deletedAt is null")
    List<String> findChannelIdsByFile(@Param("fileId") String fileId);
}
