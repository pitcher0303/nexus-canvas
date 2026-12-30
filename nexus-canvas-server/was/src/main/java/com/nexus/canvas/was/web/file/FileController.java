package com.nexus.canvas.was.web.file;

import com.nexus.canvas.application.file.FileService;
import com.nexus.canvas.application.file.FileService.Download;
import com.nexus.canvas.domain.file.FileId;
import com.nexus.canvas.was.security.AuthenticatedUser;
import java.nio.charset.StandardCharsets;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.servlet.mvc.method.annotation.StreamingResponseBody;

/// 파일 API. 올리기는 multipart `file` 하나이고, 내려받기는 서버를 거쳐 권한을 확인한 뒤 스트리밍한다.
/// 사용자가 올린 HTML·SVG가 실행되지 않도록 `nosniff`를 붙이고, PNG·JPEG·GIF·WebP 이미지만 인라인으로 준다.
@RestController
@RequestMapping("/api/files")
@RequiredArgsConstructor
public class FileController {
    private final FileService files;

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    FileRef upload(@AuthenticationPrincipal AuthenticatedUser me, @RequestPart("file") MultipartFile file) {
        return FileRef.from(files.upload(me.userId(), cleanName(file.getOriginalFilename()),
                file.getContentType(), file.getSize(), file::getInputStream));
    }

    /// `?download`가 있으면 이미지여도 내려받기(`Content-Disposition: attachment`)로 준다.
    @GetMapping("/{id}")
    ResponseEntity<StreamingResponseBody> content(@AuthenticationPrincipal AuthenticatedUser me,
                                                  @PathVariable String id,
                                                  @RequestParam(required = false) String download) {
        return respond(files.download(me.userId(), new FileId(id), false, download != null));
    }

    @GetMapping("/{id}/thumbnail")
    ResponseEntity<StreamingResponseBody> thumbnail(@AuthenticationPrincipal AuthenticatedUser me,
                                                    @PathVariable String id) {
        return respond(files.download(me.userId(), new FileId(id), true, false));
    }

    private static ResponseEntity<StreamingResponseBody> respond(Download download) {
        ContentDisposition disposition = (download.inline() ? ContentDisposition.inline()
                : ContentDisposition.attachment()).filename(download.name(), StandardCharsets.UTF_8).build();
        ResponseEntity.BodyBuilder response = ResponseEntity.ok()
                .contentType(mediaType(download.mime()))
                .header(HttpHeaders.CONTENT_DISPOSITION, disposition.toString())
                .header("X-Content-Type-Options", "nosniff")
                .header(HttpHeaders.CACHE_CONTROL, "private, no-cache");
        if (download.content().length() >= 0) {
            response.contentLength(download.content().length());
        }
        return response.body(out -> {
            try (var content = download.content()) {
                content.stream().transferTo(out);
            }
        });
    }

    private static MediaType mediaType(String mime) {
        try {
            return MediaType.parseMediaType(mime);
        } catch (IllegalArgumentException e) {
            return MediaType.APPLICATION_OCTET_STREAM;
        }
    }

    /// 브라우저가 보낸 이름에서 경로와 제어 문자를 뗀다 (옛 브라우저는 전체 경로를 보낸다).
    private static String cleanName(String name) {
        String base = name == null ? "" : name.substring(Math.max(name.lastIndexOf('/'), name.lastIndexOf('\\')) + 1);
        String cleaned = base.replaceAll("\\p{Cntrl}", "").trim();
        return cleaned.isEmpty() ? "file" : cleaned;
    }
}
