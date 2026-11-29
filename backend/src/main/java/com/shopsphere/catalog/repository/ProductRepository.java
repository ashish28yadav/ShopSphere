package com.shopsphere.catalog.repository;

import com.shopsphere.catalog.model.Product;
import java.math.BigDecimal;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;
import jakarta.persistence.LockModeType;

public interface ProductRepository extends JpaRepository<Product, Long>, JpaSpecificationExecutor<Product> {
    boolean existsBySkuIgnoreCase(String sku);
    boolean existsBySkuIgnoreCaseAndIdNot(String sku, Long id);
    long countByActiveTrue();
    long countByCategory_IdAndActiveTrue(Long categoryId);

    @EntityGraph(attributePaths = "category")
    @Query("""
        select p from Product p
        where (:term is null or lower(p.name) like lower(:term)
               or lower(p.sku) like lower(:term)
               or lower(p.brand) like lower(:term))
        """)
    Page<Product> findAdminProducts(@Param("term") String term, Pageable pageable);

    @EntityGraph(attributePaths = "category")
    Page<Product> findAllByActiveTrue(Pageable pageable);

    @EntityGraph(attributePaths = {"category", "images"})
    @Query("select p from Product p where p.id = :id")
    Optional<Product> findAdminDetailsById(@Param("id") Long id);

    @Query("select distinct p.brand from Product p where p.active = true order by p.brand asc")
    List<String> findActiveBrands();

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Product p where p.id = :id")
    Optional<Product> findByIdForUpdate(@Param("id") Long id);

    @EntityGraph(attributePaths = "category")
    @Query("select p from Product p where p.active = true and p.stockQuantity <= :threshold order by p.stockQuantity asc, p.name asc")
    List<Product> findActiveLowStock(@Param("threshold") int threshold);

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
          and (:termPattern is null or p.name ilike :termPattern
               or p.brand ilike :termPattern
               or c.name ilike :termPattern)
          and (:categoryId is null or c.id = :categoryId)
          and (:filterByBrand = false or p.brand in :brands)
          and (:minPrice is null or p.price >= :minPrice)
          and (:maxPrice is null or p.price <= :maxPrice)
          and (:minimumRating is null or p.rating >= :minimumRating)
          and (:inStock = false or p.stockQuantity > 0)
        """)
    Page<Product> search(
        @Param("termPattern") String termPattern,
        @Param("categoryId") Long categoryId,
        @Param("filterByBrand") boolean filterByBrand,
        @Param("brands") List<String> brands,
        @Param("minPrice") BigDecimal minPrice,
        @Param("maxPrice") BigDecimal maxPrice,
        @Param("minimumRating") BigDecimal minimumRating,
        @Param("inStock") boolean inStock,
        Pageable pageable
    );
}
