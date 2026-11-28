package com.shopsphere.review.dto;

import java.time.Instant;

public record ReviewResponse(
    Long id,
    Long productId,
    String author,
    int rating,
    String title,
    String body,
    boolean verifiedPurchase,
    Instant createdAt
) {
}
