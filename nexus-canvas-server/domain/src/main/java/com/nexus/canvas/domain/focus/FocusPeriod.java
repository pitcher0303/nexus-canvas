package com.nexus.canvas.domain.focus;

import com.nexus.canvas.domain.common.Guard;
import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;

/// 포커스 날짜. 하루짜리(end = null)이거나 date부터 end까지의 기간이다.
/// end가 date보다 늦지 않으면 하루짜리로 본다 (프론트 addTodo와 같은 규칙).
@Embeddable
public record FocusPeriod(
        @Column(name = "focus_date", nullable = false) LocalDate date,
        @Column(name = "end_date") LocalDate end) {

    public FocusPeriod {
        Guard.required(date, "날짜가 필요합니다");
        if (end != null && !end.isAfter(date)) {
            end = null;
        }
    }

    public static FocusPeriod day(LocalDate date) {
        return new FocusPeriod(date, null);
    }

    public boolean isRange() {
        return end != null;
    }

    /// 마지막 날. 하루짜리면 date.
    public LocalDate lastDay() {
        return end == null ? date : end;
    }

    public boolean covers(LocalDate day) {
        return !day.isBefore(date) && !day.isAfter(lastDay());
    }

    /// 시작일을 옮긴다. 기간이면 길이를 유지한다.
    public FocusPeriod movedTo(LocalDate newDate) {
        Guard.required(newDate, "날짜가 필요합니다");
        return end == null ? day(newDate) : new FocusPeriod(newDate, newDate.plusDays(ChronoUnit.DAYS.between(date, end)));
    }
}
