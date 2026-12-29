package com.nexus.canvas.infrastructure.repository.file;

import com.nexus.canvas.domain.file.FileId;
import com.nexus.canvas.domain.file.StoredFile;
import com.nexus.canvas.domain.file.StoredFileRepository;
import lombok.AllArgsConstructor;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@AllArgsConstructor
@Repository
public class StoredFileRepositoryImpl implements StoredFileRepository {
    private final StoredFileJpaRepository storedFileJpaRepository;

    @Override
    public StoredFile save(StoredFile file) {
        return storedFileJpaRepository.save(file);
    }

    @Override
    public Optional<StoredFile> findById(FileId id) {
        return storedFileJpaRepository.findById(id);
    }

    @Override
    public List<StoredFile> findAllByIds(Collection<FileId> ids) {
        return storedFileJpaRepository.findAllById(ids);
    }

    @Override
    public void delete(StoredFile file) {
        storedFileJpaRepository.delete(file);
    }
}
