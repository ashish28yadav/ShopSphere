package com.shopsphere.address.dto;

public record AddressResponse(
    Long id,
    String recipientName,
    String addressLine1,
    String addressLine2,
    String city,
    String region,
    String postalCode,
    String country,
    String phone,
    boolean defaultAddress
) {
}
