package com.nexus.canvas.infrastructure.converter;

import com.nexus.canvas.domain.common.BaseEnumInterface;
import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

/// # Abstract base enum attribute converter
/// jpa entity 컬럼으로 Enum 을 사용할 때 @Enumerated(EnumType.STRING) 이 아닌 Enum 의 값을 지정 하기위한 공통 추상 클래스
@Converter(autoApply = false)
public abstract class AbstractBaseEnumAttributeConverter<E extends Enum<E> & BaseEnumInterface<C>, C> implements AttributeConverter<E, C> {
    private final Class<E> enumClass;

    public AbstractBaseEnumAttributeConverter(Class<E> enumClass) {
        this.enumClass = enumClass;
    }

    public abstract boolean is(E enumValue, C dbData);

    public boolean isDefault(E enumValue, C dbData) {
        return enumValue.getCode().equals(dbData);
    }

    @Override
    public C convertToDatabaseColumn(E attribute) {
        return attribute == null ? null : attribute.getCode();
    }

    @Override
    public E convertToEntityAttribute(C dbData) {
        if (dbData == null)
            return null;

        for (E e : this.enumClass.getEnumConstants()) {
            if (this.is(e, dbData)) {
                return e;
            }
        }

        throw new IllegalArgumentException(String.format("Invalid enum value: %s, Enum(%s)", dbData, this.enumClass.getName()));
    }
}
