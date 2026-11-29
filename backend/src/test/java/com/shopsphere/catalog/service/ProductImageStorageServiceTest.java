package com.shopsphere.catalog.service;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.shopsphere.common.exception.BadRequestException;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import javax.imageio.ImageIO;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.mock.web.MockMultipartFile;

class ProductImageStorageServiceTest {
    @TempDir
    Path temporaryDirectory;

    @Test
    void storesValidatedPngUsingGeneratedFilename() throws Exception {
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(4, 4, BufferedImage.TYPE_INT_RGB), "png", output);
        var file = new MockMultipartFile("file", "../../product.png", "image/png", output.toByteArray());
        var storage = new ProductImageStorageService(temporaryDirectory.toString(), "http://localhost:8080/");

        String url = storage.store(file);

        assertTrue(url.matches("http://localhost:8080/media/products/[a-f0-9-]{36}\\.png"));
        try (var files = Files.list(temporaryDirectory)) {
            assertTrue(files.findAny().isPresent());
        }
    }

    @Test
    void rejectsNonImageContentEvenWithImageMimeType() {
        var file = new MockMultipartFile("file", "not-image.png", "image/png", "not an image".getBytes());
        var storage = new ProductImageStorageService(temporaryDirectory.toString(), "http://localhost:8080");

        assertThrows(BadRequestException.class, () -> storage.store(file));
    }
}
