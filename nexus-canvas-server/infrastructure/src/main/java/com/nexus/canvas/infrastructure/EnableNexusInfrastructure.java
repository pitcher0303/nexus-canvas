package com.nexus.canvas.infrastructure;


import org.springframework.context.annotation.Import;

import java.lang.annotation.*;

@Target(ElementType.TYPE)
@Retention(RetentionPolicy.RUNTIME)
@Documented
@Import(InfrastructureConfiguration.class)
public @interface EnableNexusInfrastructure {
}
