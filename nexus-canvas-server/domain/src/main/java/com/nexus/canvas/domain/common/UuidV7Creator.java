package com.nexus.canvas.domain.common;

import com.github.f4b6a3.uuid.UuidCreator;

import java.util.UUID;

public class UuidV7Creator {
    public static UUID generate() {
        return UuidCreator.getSuffixComb();
    }
}
