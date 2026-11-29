package com.shopsphere.catalog.config;

import java.nio.file.Path;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class ProductImageWebConfiguration implements WebMvcConfigurer {
    private final Path uploadDirectory;

    public ProductImageWebConfiguration(
        @Value("${app.uploads.product-directory:uploads/products}") String directory
    ) {
        uploadDirectory = Path.of(directory).toAbsolutePath().normalize();
    }

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        registry.addResourceHandler("/media/products/**")
            .addResourceLocations(uploadDirectory.toUri().toString() + "/");
    }
}
