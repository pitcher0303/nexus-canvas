package com.nexus.canvas.infrastructure.repository.file;

import com.nexus.canvas.domain.file.FileId;
import com.nexus.canvas.domain.file.StoredFile;
import org.springframework.data.jpa.repository.JpaRepository;

interface StoredFileJpaRepository extends JpaRepository<StoredFile, FileId> {
}
