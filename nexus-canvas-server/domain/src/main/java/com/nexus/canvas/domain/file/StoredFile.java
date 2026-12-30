package com.nexus.canvas.domain.file;

import com.nexus.canvas.domain.common.DomainException;
import com.nexus.canvas.domain.common.Guard;
import com.nexus.canvas.domain.identity.UserId;
import jakarta.persistence.AttributeOverride;
import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Locale;
import java.util.Set;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/// 올린 파일의 정보 (애그리거트 루트). 내용은 저장소(S3 호환)에 있고 여기에는 이름·크기·종류와
/// 저장 위치(키)만 둔다. 내용을 읽고 쓰는 일은 application의 `FileStorage` 포트가 한다.
///
/// - 크기는 1바이트 이상 100MB 이하 (넘으면 413).
/// - 저장 키는 도메인이 정한다: `files/{yyyy}/{MM}/{fileId}` (UTC). 파일 이름은 키에 넣지 않는다
///   (이름 바꾸기·한글 문제가 없다). 썸네일 키는 `thumbs/{fileId}`.
/// - 썸네일은 PNG·JPEG·GIF·WebP만 만들 수 있다 (SVG는 제외).
/// - 읽기 권한은 이 객체가 모른다 (어느 메시지·노드에 붙었는지는 서비스의 FileAccessPolicy가 정한다).
@Entity
@Table(name = "stored_files", uniqueConstraints = @UniqueConstraint(columnNames = "storage_key"))
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class StoredFile {

    public static final long MAX_SIZE = 100L * 1024 * 1024;

    private static final Set<String> THUMBNAIL_MIMES =
            Set.of("image/png", "image/jpeg", "image/gif", "image/webp");

    @EmbeddedId
    @AttributeOverride(name = "value", column = @Column(name = "id"))
    private FileId id;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false)
    private long size;

    @Column(nullable = false)
    private String mime;

    @Embedded
    @AttributeOverride(name = "value", column = @Column(name = "uploader_id", nullable = false))
    private UserId uploaderId;

    @Column(name = "created_at", nullable = false)
    private Instant at;

    @Column(name = "storage_key", nullable = false)
    private String storageKey;

    /// 썸네일이 만들어졌을 때만 값이 있다
    @Column(name = "thumbnail_key")
    private String thumbnailKey;

    /// 올린 파일을 기록한다. mime이 비어 있으면 `application/octet-stream`, 있으면 소문자로 맞추고
    /// `; charset=…` 같은 뒷부분은 뗀다.
    public static StoredFile upload(String name, long size, String mime, UserId uploader, Instant at) {
        Guard.check(size > 0, "빈 파일은 올릴 수 없습니다");
        if (size > MAX_SIZE) {
            throw new DomainException.PayloadTooLarge("파일은 100MB까지 올릴 수 있습니다");
        }
        StoredFile file = new StoredFile();
        file.id = FileId.generate();
        file.name = Guard.text(name, "파일 이름이 필요합니다");
        file.size = size;
        file.mime = normalizeMime(mime);
        file.uploaderId = Guard.required(uploader, "올린 사람이 필요합니다");
        file.at = Guard.required(at, "시각이 필요합니다");
        var utc = at.atZone(ZoneOffset.UTC);
        file.storageKey = String.format("files/%04d/%02d/%s", utc.getYear(), utc.getMonthValue(), file.id.value());
        return file;
    }

    /// 썸네일을 만들 수 있는 종류인가 (PNG·JPEG·GIF·WebP). 화면에서 바로 보여 줘도 안전한 이미지이기도 하다.
    public boolean isThumbnailable() {
        return THUMBNAIL_MIMES.contains(mime);
    }

    public boolean hasThumbnail() {
        return thumbnailKey != null;
    }

    /// 썸네일을 저장할 키 (`thumbs/{fileId}`). 서비스가 이 키로 썸네일 내용을 먼저 올리고, 성공하면
    /// [#attachThumbnail]로 기록한다 (올리지 못한 썸네일을 가리키지 않도록).
    public String thumbnailStorageKey() {
        return "thumbs/" + id.value();
    }

    /// 썸네일을 저장했다고 기록한다. 만들 수 없는 종류면 400. 이미 있으면 아무것도 하지 않는다.
    /// 썸네일 내용은 서비스가 `thumbnailStorageKey()`로 저장소에 올린다.
    public String attachThumbnail() {
        Guard.check(isThumbnailable(), "이 파일은 썸네일을 만들 수 없습니다");
        if (thumbnailKey == null) {
            this.thumbnailKey = thumbnailStorageKey();
        }
        return thumbnailKey;
    }

    private static String normalizeMime(String mime) {
        if (mime == null || mime.isBlank()) {
            return "application/octet-stream";
        }
        String base = mime.split(";", 2)[0].trim().toLowerCase(Locale.ROOT);
        return base.isEmpty() ? "application/octet-stream" : base;
    }
}
