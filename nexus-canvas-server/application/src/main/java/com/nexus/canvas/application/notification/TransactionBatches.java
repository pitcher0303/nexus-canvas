package com.nexus.canvas.application.notification;

import java.util.ArrayList;
import java.util.List;
import java.util.function.Consumer;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

/// 한 트랜잭션에서 나온 이벤트를 모아 두었다가 커밋된 뒤 한 번에 넘긴다 (알림을 사람마다 하나로 묶으려고).
/// 커밋이 안 되면(롤백) 버린다. 트랜잭션 안에서만 부른다.
final class TransactionBatches<E> {
    private final Object key = new Object();

    void add(E event, Consumer<List<E>> afterCommit) {
        @SuppressWarnings("unchecked")
        List<E> batch = (List<E>) TransactionSynchronizationManager.getResource(key);
        if (batch == null) {
            List<E> created = new ArrayList<>();
            TransactionSynchronizationManager.bindResource(key, created);
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    afterCommit.accept(List.copyOf(created));
                }

                @Override
                public void afterCompletion(int status) {
                    TransactionSynchronizationManager.unbindResourceIfPossible(key);
                }
            });
            batch = created;
        }
        batch.add(event);
    }
}
