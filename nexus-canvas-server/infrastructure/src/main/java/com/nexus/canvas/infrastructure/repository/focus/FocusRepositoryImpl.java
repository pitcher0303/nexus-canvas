package com.nexus.canvas.infrastructure.repository.focus;

import com.nexus.canvas.domain.focus.Focus;
import com.nexus.canvas.domain.focus.FocusId;
import com.nexus.canvas.domain.focus.FocusRepository;
import com.nexus.canvas.domain.identity.UserId;
import lombok.AllArgsConstructor;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@AllArgsConstructor
@Repository
public class FocusRepositoryImpl implements FocusRepository {
    private final FocusJpaRepository focusJpaRepository;

    @Override
    public Focus save(Focus focus) {
        return focusJpaRepository.save(focus);
    }

    @Override
    public Optional<Focus> findById(FocusId id) {
        return focusJpaRepository.findById(id);
    }

    @Override
    public void delete(Focus focus) {
        focusJpaRepository.delete(focus);
    }

    @Override
    public List<Focus> findAllByOwner(UserId ownerId) {
        return focusJpaRepository.findAllByOwner(ownerId.value());
    }

    @Override
    public List<Focus> findOpenByOwnerAndDate(UserId ownerId, LocalDate date) {
        return focusJpaRepository.findOpenByOwnerAndDate(ownerId.value(), date);
    }

    @Override
    public List<Focus> findOverdueByOwner(UserId ownerId, LocalDate today) {
        return focusJpaRepository.findOverdueByOwner(ownerId.value(), today);
    }
}
