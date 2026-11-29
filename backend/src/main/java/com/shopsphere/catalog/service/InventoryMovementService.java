package com.shopsphere.catalog.service;

import java.util.Objects;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

@Service
public class InventoryMovementService {
    private final JdbcTemplate jdbcTemplate;

    public InventoryMovementService(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public void record(
        Long productId,
        Long orderId,
        Long actorUserId,
        String movementType,
        int quantityDelta,
        int stockAfter,
        String note
    ) {
        jdbcTemplate.update("""
            INSERT INTO inventory_movements
                (product_id, order_id, actor_user_id, movement_type, quantity_delta, stock_after, note, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
            """,
            productId,
            orderId,
            actorUserId,
            Objects.requireNonNull(movementType),
            quantityDelta,
            stockAfter,
            note
        );
    }
}
