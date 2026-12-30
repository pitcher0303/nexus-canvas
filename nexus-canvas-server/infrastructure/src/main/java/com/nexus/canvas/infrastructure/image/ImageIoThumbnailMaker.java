package com.nexus.canvas.infrastructure.image;

import com.nexus.canvas.application.file.ThumbnailMaker;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.Iterator;
import java.util.Optional;
import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

/// JDK `ImageIO`로 이미지를 긴 변 320px 이하 PNG로 줄인다. 이미지는 첫 장만 쓴다 (움직이는 GIF도).
/// JDK는 WebP를 읽지 못해서 WebP는 썸네일 없이 올라간다 (읽기 플러그인을 넣으면 된다).
/// 아주 큰 이미지(4천만 화소 초과)는 메모리를 아끼려고 읽지 않는다.
@Slf4j
@Component
class ImageIoThumbnailMaker implements ThumbnailMaker {
    static final int MAX_SIDE = 320;
    static final long MAX_PIXELS = 40_000_000L;

    static {
        System.setProperty("java.awt.headless", "true");
    }

    @Override
    public Optional<byte[]> make(InputStream image, String mime) {
        try (ImageInputStream input = ImageIO.createImageInputStream(image)) {
            Iterator<ImageReader> readers = ImageIO.getImageReaders(input);
            if (!readers.hasNext()) {
                return Optional.empty();
            }
            ImageReader reader = readers.next();
            try {
                reader.setInput(input, true, true);
                if ((long) reader.getWidth(0) * reader.getHeight(0) > MAX_PIXELS) {
                    return Optional.empty();
                }
                return Optional.of(toPng(scaled(reader.read(0))));
            } finally {
                reader.dispose();
            }
        } catch (IOException | RuntimeException e) {
            log.debug("이미지를 읽지 못해 썸네일을 만들지 않습니다", e);
            return Optional.empty();
        }
    }

    private static BufferedImage scaled(BufferedImage source) {
        double ratio = Math.min(1.0, (double) MAX_SIDE / Math.max(source.getWidth(), source.getHeight()));
        int width = Math.max(1, (int) Math.round(source.getWidth() * ratio));
        int height = Math.max(1, (int) Math.round(source.getHeight() * ratio));
        BufferedImage out = new BufferedImage(width, height, BufferedImage.TYPE_INT_ARGB);
        var graphics = out.createGraphics();
        graphics.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
        graphics.drawImage(source, 0, 0, width, height, null);
        graphics.dispose();
        return out;
    }

    private static byte[] toPng(BufferedImage image) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        ImageIO.write(image, "png", out);
        return out.toByteArray();
    }
}
