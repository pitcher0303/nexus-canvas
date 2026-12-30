package com.nexus.canvas.infrastructure.storage.s3;

import com.nexus.canvas.application.file.ContentSource;
import com.nexus.canvas.application.file.FileStorage;
import com.nexus.canvas.application.file.FileStorageException;
import com.nexus.canvas.application.file.StoredContent;
import com.nexus.canvas.domain.common.DomainException;
import lombok.AllArgsConstructor;
import software.amazon.awssdk.core.ResponseInputStream;
import software.amazon.awssdk.core.exception.SdkException;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.http.ContentStreamProvider;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.DeleteObjectRequest;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.GetObjectResponse;
import software.amazon.awssdk.services.s3.model.NoSuchKeyException;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;

import java.io.IOException;
import java.io.UncheckedIOException;

/// S3 호환 저장소(Garage)에 파일 내용을 읽고 쓰는 [FileStorage] 구현.
@AllArgsConstructor
public class S3FileStorage implements FileStorage {
    private final S3StorageProperties properties;
    private final S3Client s3Client;

    @Override
    public void put(String key, ContentSource content, long length, String contentType) {
        PutObjectRequest request = PutObjectRequest.builder()
                .bucket(this.properties.getBucket())
                .key(key)
                .contentType(contentType)
                .contentLength(length)
                .build();
        // SDK는 서명 계산·재시도 때 내용을 다시 읽으므로, 읽을 때마다 새 스트림을 여는 제공자를 넘긴다.
        ContentStreamProvider provider = () -> {
            try {
                return content.open();
            } catch (IOException e) {
                throw new UncheckedIOException("파일 내용을 읽지 못했습니다", e);
            }
        };
        try {
            this.s3Client.putObject(request, RequestBody.fromContentProvider(provider, length, contentType));
        } catch (SdkException e) {
            throw new FileStorageException("파일을 저장소에 올리지 못했습니다: " + key, e);
        }
    }

    @Override
    public StoredContent get(String key) {
        GetObjectRequest request = GetObjectRequest.builder()
                .bucket(this.properties.getBucket())
                .key(key)
                .build();
        try {
            ResponseInputStream<GetObjectResponse> response = this.s3Client.getObject(request);
            GetObjectResponse head = response.response();
            long length = head.contentLength() == null ? -1L : head.contentLength();
            return new StoredContent(response, length, head.contentType());
        } catch (NoSuchKeyException e) {
            throw new DomainException.NotFound("파일을 찾을 수 없습니다");
        } catch (SdkException e) {
            throw new FileStorageException("저장소에서 파일을 읽지 못했습니다: " + key, e);
        }
    }

    /// 없는 키를 지워도 S3는 오류 없이 끝난다.
    @Override
    public void delete(String key) {
        try {
            this.s3Client.deleteObject(DeleteObjectRequest.builder()
                    .bucket(this.properties.getBucket())
                    .key(key)
                    .build());
        } catch (SdkException e) {
            throw new FileStorageException("저장소에서 파일을 지우지 못했습니다: " + key, e);
        }
    }
}
