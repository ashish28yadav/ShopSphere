package com.shopsphere.catalog.repository;

import com.shopsphere.catalog.model.Product;
import java.math.BigDecimal;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.Optional;
import jakarta.persistence.LockModeType;

public interface ProductRepository extends JpaRepository<Product, Long>, JpaSpecificationExecutor<Product> {
    @Query("""
        select distinct p from Product p
        left join fetch p.category
        left join fetch p.images
        where p.id = :id and p.active = true
        """)
    Optional<Product> findActiveDetailsById(@Param("id") Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Product p where p.id = :id and p.active = true")
    Optional<Product> findActiveByIdForUpdate(@Param("id") Long id);

    @Query("""
        select p from Product p join p.category c
        where p.active = true
          and (:term is null or lower(p.name) like lower(concat('%', :term, '%'))
               or lower(p.brand) like lower(concat('%', :term, '%'))
               or lower(c.name) like lower(concat('%', :term, '%')))
          and (:categoryId is null or c.id = :categoryId)
          and (:brand is null or lower(p.brand) = lower(:brand))
          and (:minPrice is null or p.price >= :minPrice)
          and (:maxPrice is null or p.price <= :maxPrice)
          and (:minimumRating is null or p.rating >= :minimumRating)
          and (:inStock = false or p.stockQuantity > 0)
        """)
    Page<Product> search(
        @Param("term") String term,
        @Param("categoryId") Long categoryId,
        @Param("brand") String brand,
        @Param("minPrice") BigDecimal minPrice,
        @Param("maxPrice") BigDecimal maxPrice,
        @Param("minimumRating") BigDecimal minimumRating,
        @Param("inStock") boolean inStock,
        Pageable pageable
    );
}
