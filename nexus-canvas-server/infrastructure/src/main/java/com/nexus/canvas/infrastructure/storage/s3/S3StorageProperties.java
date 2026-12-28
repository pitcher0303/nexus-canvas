package com.nexus.canvas.infrastructure.storage.s3;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;

/// S3 호환 저장소 설정. 값을 바꿔 다시 읽어야(Spring Cloud refresh·Bus) 하므로 record가 아니라
/// setter가 있는 클래스다 (생성자 바인딩 객체는 refresh로 다시 바인딩되지 않는다).
/// 이미 만들어 둔 S3Client에는 반영되지 않으니, 갱신이 필요하면 S3Client·S3FileStorage 빈에 `@RefreshScope`가 필요하다.
@Getter
@Setter
@ConfigurationProperties(prefix = "nexus.canvas.storage.s3")
public class S3StorageProperties {
    private String endpoint;
    private String bucket;
    private String accessKeyId;
    private String secretAccessKey;
    private String region;
}
