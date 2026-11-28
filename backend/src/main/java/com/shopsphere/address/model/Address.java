package com.shopsphere.address.model;

import com.shopsphere.common.model.AuditedEntity;
import com.shopsphere.user.model.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "addresses", indexes = {
    @Index(name = "idx_addresses_user", columnList = "user_id"),
    @Index(name = "idx_addresses_user_default", columnList = "user_id, is_default")
})
public class Address extends AuditedEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @NotBlank
    @Size(max = 120)
    @Column(name = "recipient_name", nullable = false, length = 120)
    private String recipientName;

    @NotBlank
    @Size(max = 180)
    @Column(name = "address_line1", nullable = false, length = 180)
    private String addressLine1;

    @Size(max = 180)
    @Column(name = "address_line2", length = 180)
    private String addressLine2;

    @NotBlank
    @Size(max = 100)
    @Column(nullable = false, length = 100)
    private String city;

    @NotBlank
    @Size(max = 100)
    @Column(nullable = false, length = 100)
    private String region;

    @NotBlank
    @Size(max = 20)
    @Column(name = "postal_code", nullable = false, length = 20)
    private String postalCode;

    @NotBlank
    @Size(max = 2)
    @Column(nullable = false, length = 2)
    private String country = "US";

    @NotBlank
    @Size(max = 32)
    @Column(nullable = false, length = 32)
    private String phone;

    @Column(name = "is_default", nullable = false)
    private boolean defaultAddress;
}
