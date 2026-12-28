package com.nexus.canvas.domain.messaging;

import com.nexus.canvas.domain.common.Guard;
import com.nexus.canvas.domain.file.FileId;
import jakarta.persistence.AttributeOverride;
import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/// 메시지에 붙은 파일 한 줄. Message 안의 엔티티이고 순서는 Message가 정한다.
@Entity
@Table(name = "message_files")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class MessageFile {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Embedded
    @AttributeOverride(name = "value", column = @Column(name = "file_id", nullable = false))
    private FileId fileId;

    MessageFile(FileId fileId) {
        this.fileId = Guard.required(fileId, "파일이 필요합니다");
    }
}
