package com.shopsphere.address.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record AddressRequest(
    @NotBlank @Size(max = 120) String recipientName,
    @NotBlank @Size(max = 180) String addressLine1,
    @Size(max = 180) String addressLine2,
    @NotBlank @Size(max = 100) String city,
    @NotBlank @Size(max = 100) String region,
    @NotBlank @Size(max = 20) String postalCode,
    @NotBlank @Pattern(regexp = "^[A-Za-z]{2}$") String country,
    @NotBlank @Size(max = 32) String phone,
    boolean defaultAddress
) {
}
