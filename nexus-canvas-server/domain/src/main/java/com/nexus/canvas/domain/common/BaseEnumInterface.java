package com.nexus.canvas.domain.common;

/// # Base enum interface
/// Entity 에 Enum 을 사용하고자 할때 @Enumerated(EnumType.STRING) 이 아닌 값을 쓰고자 하면 구현해야함.
public interface BaseEnumInterface<C> {
    C getCode();
}
