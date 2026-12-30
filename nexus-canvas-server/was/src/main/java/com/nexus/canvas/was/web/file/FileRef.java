package com.nexus.canvas.was.web.file;

import com.nexus.canvas.application.file.FileView;

/// 파일 참조: 메시지·노드 첨부·업로드 응답이 같이 쓴다.
/// `url`은 원본(권한 확인 후 스트리밍), `thumbUrl`은 썸네일이 있을 때만 (PNG·JPEG·GIF 이미지).
public record FileRef(String id, String name, long size, String mime, String url, String thumbUrl) {

    public static FileRef from(FileView view) {
        String url = "/api/files/" + view.id().value();
        return new FileRef(view.id().value(), view.name(), view.size(), view.mime(), url,
                view.hasThumbnail() ? url + "/thumbnail" : null);
    }
}
