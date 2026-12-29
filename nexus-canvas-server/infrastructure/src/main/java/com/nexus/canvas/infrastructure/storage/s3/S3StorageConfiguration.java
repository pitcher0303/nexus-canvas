package com.nexus.canvas.infrastructure.storage.s3;

import lombok.AllArgsConstructor;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import software.amazon.awssdk.auth.credentials.AwsBasicCredentials;
import software.amazon.awssdk.auth.credentials.StaticCredentialsProvider;
import software.amazon.awssdk.core.checksums.RequestChecksumCalculation;
import software.amazon.awssdk.core.checksums.ResponseChecksumValidation;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.s3.S3Client;

import java.net.URI;

@ConditionalOnProperty(prefix = "nexus.canvas.storage.s3", name = "endpoint")
@EnableConfigurationProperties(S3StorageProperties.class)
@AllArgsConstructor
@Configuration
public class S3StorageConfiguration {
    private final S3StorageProperties s3Properties;

    /// Garage 같은 S3 호환 저장소용 설정: path-style 주소, 청크 인코딩 끔, 체크섬은 필요할 때만.
    /// (최신 SDK는 기본으로 CRC 체크섬 트레일러를 붙이는데 호환 저장소가 거부할 수 있다.)
    @Bean
    public S3Client s3Client() {
        AwsBasicCredentials credentials = AwsBasicCredentials.builder()
                .accessKeyId(this.s3Properties.getAccessKeyId())
                .secretAccessKey(this.s3Properties.getSecretAccessKey())
                .build();

        return S3Client.builder()
                .region(Region.of(this.s3Properties.getRegion()))
                .credentialsProvider(StaticCredentialsProvider.create(credentials))
                .endpointOverride(URI.create(this.s3Properties.getEndpoint()))
                .requestChecksumCalculation(RequestChecksumCalculation.WHEN_REQUIRED)
                .responseChecksumValidation(ResponseChecksumValidation.WHEN_REQUIRED)
                .serviceConfiguration(builder -> builder.pathStyleAccessEnabled(true)
                        .chunkedEncodingEnabled(false))
                .build();
    }

    @Bean
    public S3FileStorage s3FileStorage(S3Client s3Client) {
        return new S3FileStorage(this.s3Properties, s3Client);
    }
}
