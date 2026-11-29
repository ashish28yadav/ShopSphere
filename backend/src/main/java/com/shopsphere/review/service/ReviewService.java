package com.shopsphere.review.service;

import com.shopsphere.catalog.repository.ProductRepository;
import com.shopsphere.common.dto.PageResponse;
import com.shopsphere.common.exception.ConflictException;
import com.shopsphere.common.exception.ResourceNotFoundException;
import com.shopsphere.common.model.OrderStatus;
import com.shopsphere.common.model.PaymentStatus;
import com.shopsphere.review.dto.CreateReviewRequest;
import com.shopsphere.review.dto.ReviewResponse;
import com.shopsphere.review.model.Review;
import com.shopsphere.review.repository.ReviewRepository;
import com.shopsphere.order.repository.OrderItemRepository;
import com.shopsphere.user.repository.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ReviewService {
    private final ReviewRepository reviewRepository;
    private final ProductRepository productRepository;
    private final UserRepository userRepository;
    private final OrderItemRepository orderItemRepository;

    public ReviewService(
        ReviewRepository reviewRepository,
        ProductRepository productRepository,
        UserRepository userRepository,
        OrderItemRepository orderItemRepository
    ) {
        this.reviewRepository = reviewRepository;
        this.productRepository = productRepository;
        this.userRepository = userRepository;
        this.orderItemRepository = orderItemRepository;
    }

    @Transactional(readOnly = true)
    public PageResponse<ReviewResponse> list(Long productId, int page, int size) {
        if (!productRepository.existsById(productId)) throw new ResourceNotFoundException("Product not found.");
        Page<Review> reviews = reviewRepository.findAllByProductId(
            productId,
            PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"))
        );
        return PageResponse.from(reviews.map(this::toResponse));
    }

    @Transactional
    public ReviewResponse create(String email, Long productId, CreateReviewRequest request) {
        var user = userRepository.findByEmailIgnoreCase(email)
            .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        var product = productRepository.findActiveByIdForUpdate(productId)
            .orElseThrow(() -> new ResourceNotFoundException("Product not found."));
        if (reviewRepository.existsByUserIdAndProductId(user.getId(), productId)) {
            throw new ConflictException("You have already reviewed this product.");
        }
        Review review = new Review();
        review.setUser(user);
        review.setProduct(product);
        review.setRating(request.rating());
        review.setTitle(request.title().trim());
        review.setBody(request.body().trim());
        review.setVerifiedPurchase(orderItemRepository.existsCapturedPurchase(
            user.getId(), productId, OrderStatus.CANCELLED, PaymentStatus.CAPTURED
        ));
        Review saved = reviewRepository.save(review);

        long count = (long) product.getReviewCount() + 1;
        var nextRating = product.getRating()
            .multiply(java.math.BigDecimal.valueOf(product.getReviewCount()))
            .add(java.math.BigDecimal.valueOf(request.rating()))
            .divide(java.math.BigDecimal.valueOf(count), 2, java.math.RoundingMode.HALF_UP);
        product.setReviewCount(Math.toIntExact(count));
        product.setRating(nextRating);
        return toResponse(saved);
    }

    private ReviewResponse toResponse(Review review) {
        return new ReviewResponse(
            review.getId(), review.getProduct().getId(), review.getUser().getFullName(),
            review.getRating(), review.getTitle(), review.getBody(),
            review.isVerifiedPurchase(), review.getCreatedAt()
        );
    }
}
