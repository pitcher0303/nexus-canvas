package com.nexus.canvas.application.file;

import com.nexus.canvas.domain.common.DomainException;
import com.nexus.canvas.domain.file.FileId;
import com.nexus.canvas.domain.file.StoredFile;
import com.nexus.canvas.domain.file.StoredFileRepository;
import com.nexus.canvas.domain.identity.UserId;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.time.Clock;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/// 파일 유스케이스: 올리기, 내려받기(원본·썸네일). 내용은 `FileStorage`(S3 호환)에, 정보는 DB에 둔다.
///
/// - 올리기: 검증 → 내용 저장 → (이미지면) 썸네일 → 정보 저장. 정보 저장이 실패하면 올린 내용을 지운다.
///   썸네일을 못 만들어도 올리기는 성공한다 (썸네일 없이).
/// - 내려받기: 올린 사람, 또는 이 파일이 붙은 방·노드를 볼 수 있는 사람만 (아니면 403).
///   `thumbnail`이면 썸네일을 준다 (없으면 404).
@Slf4j
@Service
@RequiredArgsConstructor
public class FileService {
    private static final String THUMBNAIL_MIME = "image/png";

    private final StoredFileRepository files;
    private final FileStorage storage;
    private final ThumbnailMaker thumbnailMaker;
    private final FileAccessQueryRepository accessQuery;
    private final Clock clock;

    /// 내려받을 파일. `inline`은 브라우저가 바로 보여 줘도 되는 이미지(PNG·JPEG·GIF·WebP 원본, 썸네일)일 때만 true다.
    /// `content`는 받은 쪽이 다 쓰고 닫아야 한다.
    public record Download(String name, String mime, boolean inline, StoredContent content) {
    }

    /// 올린 파일을 저장한다. `size`는 바이트 수이고 1바이트 이상 100MB 이하여야 한다 (0이면 400, 넘으면 413).
    public FileView upload(UserId uploader, String name, String mime, long size, ContentSource source) {
        StoredFile file = StoredFile.upload(name, size, mime, uploader, clock.instant());
        try (InputStream in = source.open()) {
            storage.put(file.getStorageKey(), in, size, file.getMime());
        } catch (IOException e) {
            throw new UncheckedIOException("파일 내용을 읽지 못했습니다", e);
        }
        boolean thumbnail = storeThumbnail(file, source);
        try {
            files.save(file);
        } catch (RuntimeException e) {
            deleteQuietly(file.getStorageKey());
            if (thumbnail) {
                deleteQuietly(file.getThumbnailKey());
            }
            throw e;
        }
        return new FileView(file.getId(), file.getName(), file.getSize(), file.getMime(), file.hasThumbnail());
    }

    /// 파일 내용을 연다. `thumbnail`이면 썸네일, `attachment`면 이미지여도 내려받기로 준다.
    /// 이미지가 아닌 파일(HTML·SVG 등)은 항상 내려받기로 준다 (브라우저가 스크립트를 실행하지 못하게).
    @Transactional(readOnly = true)
    public Download download(UserId viewer, FileId id, boolean thumbnail, boolean attachment) {
        StoredFile file = files.findById(id)
                .orElseThrow(() -> new DomainException.NotFound("파일을 찾을 수 없습니다"));
        if (!file.getUploaderId().equals(viewer) && !accessQuery.isReadableByAttachment(id, viewer)) {
            throw new DomainException.Forbidden("이 파일을 볼 권한이 없습니다");
        }
        if (thumbnail) {
            if (!file.hasThumbnail()) {
                throw new DomainException.NotFound("썸네일이 없습니다");
            }
            return new Download(file.getName(), THUMBNAIL_MIME, true, storage.get(file.getThumbnailKey()));
        }
        boolean inline = file.isThumbnailable() && !attachment;
        return new Download(file.getName(), file.getMime(), inline, storage.get(file.getStorageKey()));
    }

    /// 썸네일을 만들어 올리고 기록한다. 실패해도 올리기는 계속한다. 올렸으면 true.
    private boolean storeThumbnail(StoredFile file, ContentSource source) {
        if (!file.isThumbnailable()) {
            return false;
        }
        try (InputStream in = source.open()) {
            Optional<byte[]> bytes = thumbnailMaker.make(in, file.getMime());
            if (bytes.isEmpty()) {
                return false;
            }
            storage.put(file.thumbnailStorageKey(), new ByteArrayInputStream(bytes.get()), bytes.get().length,
                    THUMBNAIL_MIME);
            file.attachThumbnail();
            return true;
        } catch (IOException | RuntimeException e) {
            log.warn("썸네일을 만들지 못해 건너뜁니다: {}", file.getId(), e);
            return false;
        }
    }

    private void deleteQuietly(String key) {
        try {
            storage.delete(key);
        } catch (RuntimeException e) {
            log.warn("올린 파일 내용을 지우지 못했습니다: {}", key, e);
        }
    }
}
