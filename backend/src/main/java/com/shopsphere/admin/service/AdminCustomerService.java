package com.shopsphere.admin.service;

import com.shopsphere.admin.dto.AdminCustomerProjection;
import com.shopsphere.admin.dto.AdminCustomerResponse;
import com.shopsphere.common.dto.PageResponse;
import com.shopsphere.common.model.OrderStatus;
import com.shopsphere.user.repository.UserRepository;
import java.util.List;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AdminCustomerService {
    private static final List<OrderStatus> SALES_STATUSES = List.of(
        OrderStatus.CONFIRMED, OrderStatus.PROCESSING, OrderStatus.SHIPPED, OrderStatus.DELIVERED
    );
    private final UserRepository userRepository;

    public AdminCustomerService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public PageResponse<AdminCustomerResponse> list(String search, int page, int size) {
        String term = search == null || search.isBlank() ? null : "%" + search.trim() + "%";
        return PageResponse.from(userRepository.findAdminCustomers(
            SALES_STATUSES, term, PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"))
        ).map(this::toResponse));
    }

    private AdminCustomerResponse toResponse(AdminCustomerProjection customer) {
        return new AdminCustomerResponse(
            customer.getId(), customer.getFullName(), customer.getEmail(), customer.getCreatedAt(),
            customer.getOrderCount() == null ? 0 : customer.getOrderCount(),
            customer.getTotalSpend() == null ? java.math.BigDecimal.ZERO : customer.getTotalSpend()
        );
    }
}
