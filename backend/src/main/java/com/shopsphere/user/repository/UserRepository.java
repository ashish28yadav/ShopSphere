package com.shopsphere.user.repository;

import com.shopsphere.user.model.User;
import com.shopsphere.admin.dto.AdminCustomerProjection;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmailIgnoreCase(String email);
    boolean existsByEmailIgnoreCase(String email);

    @Query(value = """
        select u.id as id, u.fullName as fullName, u.email as email, u.createdAt as createdAt,
               (select count(o.id) from Order o where o.user.id = u.id) as orderCount,
               (select coalesce(sum(o.totalAmount), 0) from Order o
                 where o.user.id = u.id and o.status in :statuses) as totalSpend
        from User u join u.roles role
        where role.name = 'CUSTOMER'
          and (:term is null or lower(u.fullName) like lower(:term) or lower(u.email) like lower(:term))
        """,
        countQuery = """
            select count(distinct u.id) from User u join u.roles role
            where role.name = 'CUSTOMER'
              and (:term is null or lower(u.fullName) like lower(:term) or lower(u.email) like lower(:term))
            """)
    Page<AdminCustomerProjection> findAdminCustomers(
        @Param("statuses") java.util.List<com.shopsphere.common.model.OrderStatus> statuses,
        @Param("term") String term,
        Pageable pageable
    );

    @Query("select count(distinct u.id) from User u join u.roles role where role.name = 'CUSTOMER'")
    long countCustomers();
}
