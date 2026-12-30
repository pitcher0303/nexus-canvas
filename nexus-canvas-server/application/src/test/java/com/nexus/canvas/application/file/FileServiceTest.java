package com.nexus.canvas.application.file;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.nexus.canvas.domain.common.DomainException;
import com.nexus.canvas.domain.file.StoredFile;
import com.nexus.canvas.domain.file.StoredFileRepository;
import com.nexus.canvas.domain.identity.UserId;
import java.io.ByteArrayInputStream;
import java.io.InputStream;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

/// 파일 서비스: 올리기 검증·정리와 내려받기 권한을 확인한다 (저장소·썸네일·조회는 가짜).
class FileServiceTest {
    private final UserId me = new UserId("u1");
    private final UserId other = new UserId("u2");
    private final StoredFileRepository files = mock(StoredFileRepository.class);
    private final FileStorage storage = mock(FileStorage.class);
    private final ThumbnailMaker thumbnails = mock(ThumbnailMaker.class);
    private final FileAccessQueryRepository access = mock(FileAccessQueryRepository.class);
    private FileService service;

    @BeforeEach
    void setUp() {
        service = new FileService(files, storage, thumbnails, access, Clock.fixed(Instant.EPOCH, ZoneOffset.UTC));
        when(thumbnails.make(any(), anyString())).thenReturn(Optional.empty());
    }

    private ContentSource bytes(int size) {
        return () -> new ByteArrayInputStream(new byte[size]);
    }

    private StoredFile saved(String mime) {
        StoredFile file = StoredFile.upload("a.png", 10, mime, me, Instant.EPOCH);
        when(files.findById(file.getId())).thenReturn(Optional.of(file));
        when(storage.get(anyString())).thenReturn(new StoredContent(InputStream.nullInputStream(), 0, mime));
        return file;
    }

    @Test
    void 빈_파일은_올릴_수_없다() {
        assertThatThrownBy(() -> service.upload(me, "a.txt", "text/plain", 0, bytes(0)))
                .isInstanceOf(DomainException.Invalid.class);
        verify(storage, never()).put(anyString(), any(), anyLong(), anyString());
    }

    @Test
    void 백메가를_넘으면_413이다() {
        assertThatThrownBy(() -> service.upload(me, "big.bin", null, StoredFile.MAX_SIZE + 1, bytes(1)))
                .isInstanceOf(DomainException.PayloadTooLarge.class);
    }

    @Test
    void 썸네일을_못_만들어도_올리기는_성공한다() {
        when(thumbnails.make(any(), anyString())).thenThrow(new IllegalStateException("깨진 이미지"));

        FileView view = service.upload(me, "a.png", "image/png", 4, bytes(4));

        assertThat(view.hasThumbnail()).isFalse();
        verify(files).save(any(StoredFile.class));
    }

    @Test
    void 정보_저장이_실패하면_올린_내용을_지운다() {
        doThrow(new IllegalStateException("DB 오류")).when(files).save(any(StoredFile.class));

        assertThatThrownBy(() -> service.upload(me, "a.txt", "text/plain", 3, bytes(3)))
                .isInstanceOf(IllegalStateException.class);
        verify(storage).delete(anyString());
    }

    @Test
    void 붙지_않은_파일은_올린_사람만_내려받는다() {
        StoredFile file = saved("image/png");
        when(access.isReadableByAttachment(any(), eq(other))).thenReturn(false);

        assertThat(service.download(me, file.getId(), false, false).inline()).isTrue();
        assertThatThrownBy(() -> service.download(other, file.getId(), false, false))
                .isInstanceOf(DomainException.Forbidden.class);
    }

    @Test
    void 붙은_곳을_볼_수_있으면_내려받는다() {
        StoredFile file = saved("application/pdf");
        when(access.isReadableByAttachment(file.getId(), other)).thenReturn(true);

        assertThat(service.download(other, file.getId(), false, false).inline()).isFalse();
    }

    @Test
    void 이미지가_아니면_인라인으로_주지_않고_썸네일이_없으면_404다() {
        StoredFile svg = saved("image/svg+xml");

        assertThat(service.download(me, svg.getId(), false, false).inline()).isFalse();
        assertThatThrownBy(() -> service.download(me, svg.getId(), true, false))
                .isInstanceOf(DomainException.NotFound.class);
    }
}
