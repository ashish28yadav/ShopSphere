package com.shopsphere.catalog.service;

import com.shopsphere.common.exception.BadRequestException;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;
import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

@Service
public class ProductImageStorageService {
    private static final long MAX_FILE_BYTES = 5_000_000;
    private static final long MAX_PIXELS = 40_000_000;
    private static final Set<String> ACCEPTED_MIME_TYPES = Set.of("image/jpeg", "image/png");
    private final Path uploadDirectory;
    private final String publicBaseUrl;

    public ProductImageStorageService(
        @Value("${app.uploads.product-directory:uploads/products}") String directory,
        @Value("${app.uploads.public-base-url:http://localhost:8080}") String publicBaseUrl
    ) {
        uploadDirectory = Path.of(directory).toAbsolutePath().normalize();
        this.publicBaseUrl = publicBaseUrl.replaceAll("/+$", "");
    }

    public String store(MultipartFile file) {
        if (file == null || file.isEmpty()) throw new BadRequestException("Choose a non-empty image file.");
        if (file.getSize() > MAX_FILE_BYTES) throw new BadRequestException("Product images must be 5 MB or smaller.");

        String mimeType = file.getContentType() == null ? "" : file.getContentType().toLowerCase(Locale.ROOT);
        if (!ACCEPTED_MIME_TYPES.contains(mimeType)) {
            throw new BadRequestException("Upload a JPEG or PNG product image.");
        }

        String extension;
        try (ImageInputStream input = ImageIO.createImageInputStream(file.getInputStream())) {
            if (input == null) throw new BadRequestException("The uploaded file is not a valid image.");
            var readers = ImageIO.getImageReaders(input);
            if (!readers.hasNext()) throw new BadRequestException("The uploaded file is not a valid JPEG or PNG image.");
            ImageReader reader = readers.next();
            try {
                reader.setInput(input, true, true);
                String format = reader.getFormatName().toLowerCase(Locale.ROOT);
                int width = reader.getWidth(0);
                int height = reader.getHeight(0);
                if (width <= 0 || height <= 0 || (long) width * height > MAX_PIXELS) {
                    throw new BadRequestException("The image dimensions are too large.");
                }
                extension = switch (format) {
                    case "jpeg", "jpg" -> {
                        if (!mimeType.equals("image/jpeg")) throw new BadRequestException("The image file type does not match its content.");
                        yield ".jpg";
                    }
                    case "png" -> {
                        if (!mimeType.equals("image/png")) throw new BadRequestException("The image file type does not match its content.");
                        yield ".png";
                    }
                    default -> throw new BadRequestException("Upload a JPEG or PNG product image.");
                };
            } finally {
                reader.dispose();
            }
        } catch (IOException exception) {
            throw new IllegalStateException("Product image could not be read.", exception);
        }

        String filename = UUID.randomUUID() + extension;
        Path target = uploadDirectory.resolve(filename).normalize();
        if (!target.startsWith(uploadDirectory)) throw new IllegalStateException("Product image path escaped its upload directory.");
        try {
            Files.createDirectories(uploadDirectory);
            file.transferTo(target);
        } catch (IOException exception) {
            throw new IllegalStateException("Product image could not be stored.", exception);
        }
        return publicBaseUrl + "/media/products/" + filename;
    }
}
