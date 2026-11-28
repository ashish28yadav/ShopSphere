package com.shopsphere.catalog.repository;

import com.shopsphere.catalog.model.Category;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CategoryRepository extends JpaRepository<Category, Long> {
    List<Category> findAllByActiveTrueOrderByNameAsc();
    Optional<Category> findBySlugIgnoreCaseAndActiveTrue(String slug);
}
