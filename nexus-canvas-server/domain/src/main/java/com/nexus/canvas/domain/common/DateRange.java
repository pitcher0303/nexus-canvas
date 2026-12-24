package com.nexus.canvas.domain.common;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import java.time.LocalDate;

/**
 * 시작일 ≤ 종료일인 기간 (스프린트 등). 둘 다 필요하다.
 */
@Embeddable
public record DateRange(
        @Column(name = "start_date", nullable = false) LocalDate start,
        @Column(name = "end_date", nullable = false) LocalDate end) {

    public DateRange {
        Guard.required(start, "시작일이 필요합니다");
        Guard.required(end, "종료일이 필요합니다");
        Guard.check(!start.isAfter(end), "시작일이 종료일보다 늦을 수 없습니다");
    }
}
