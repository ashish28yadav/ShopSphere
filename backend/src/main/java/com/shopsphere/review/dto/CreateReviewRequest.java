package com.shopsphere.review.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CreateReviewRequest(
    @Min(1) @Max(5) int rating,
    @NotBlank @Size(max = 140) String title,
    @NotBlank @Size(max = 4000) String body
) {
}
