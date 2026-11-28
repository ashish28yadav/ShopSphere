package com.shopsphere.order.service;

import com.shopsphere.common.exception.ResourceNotFoundException;
import com.shopsphere.order.dto.PaymentResponse;
import com.shopsphere.order.repository.PaymentRepository;
import com.shopsphere.user.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PaymentService {
    private final PaymentRepository paymentRepository;
    private final UserRepository userRepository;

    public PaymentService(PaymentRepository paymentRepository, UserRepository userRepository) {
        this.paymentRepository = paymentRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public PaymentResponse findByOrder(String email, Long orderId) {
        Long userId = userRepository.findByEmailIgnoreCase(email)
            .orElseThrow(() -> new ResourceNotFoundException("User not found."))
            .getId();
        var payment = paymentRepository.findByOrder_IdAndOrder_User_Id(orderId, userId)
            .orElseThrow(() -> new ResourceNotFoundException("Payment not found."));
        return new PaymentResponse(
            payment.getId(),
            payment.getOrder().getId(),
            payment.getOrder().getOrderNumber(),
            payment.getMethod(),
            payment.getStatus(),
            payment.getAmount(),
            payment.getProviderReference(),
            payment.getCreatedAt()
        );
    }
}
