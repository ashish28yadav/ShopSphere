package com.shopsphere.address.service;

import com.shopsphere.address.dto.AddressRequest;
import com.shopsphere.address.dto.AddressResponse;
import com.shopsphere.address.model.Address;
import com.shopsphere.address.repository.AddressRepository;
import com.shopsphere.common.exception.ResourceNotFoundException;
import com.shopsphere.common.exception.ConflictException;
import com.shopsphere.order.repository.OrderRepository;
import com.shopsphere.user.repository.UserRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AddressService {
    private final AddressRepository addressRepository;
    private final UserRepository userRepository;
    private final OrderRepository orderRepository;

    public AddressService(AddressRepository addressRepository, UserRepository userRepository, OrderRepository orderRepository) {
        this.addressRepository = addressRepository;
        this.userRepository = userRepository;
        this.orderRepository = orderRepository;
    }

    @Transactional(readOnly = true)
    public List<AddressResponse> list(String email) {
        Long userId = requireUserId(email);
        return addressRepository.findAllByUserIdOrderByDefaultAddressDescCreatedAtDesc(userId)
            .stream().map(this::toResponse).toList();
    }

    @Transactional
    public AddressResponse create(String email, AddressRequest request) {
        Long userId = requireUserId(email);
        Address address = new Address();
        address.setUser(userRepository.getReferenceById(userId));
        apply(address, request);
        if (request.defaultAddress() || !addressRepository.existsByUserId(userId)) {
            markOtherAddressesNonDefault(userId);
            address.setDefaultAddress(true);
        }
        return toResponse(addressRepository.save(address));
    }

    @Transactional
    public AddressResponse update(String email, Long addressId, AddressRequest request) {
        Long userId = requireUserId(email);
        Address address = addressRepository.findByIdAndUserId(addressId, userId)
            .orElseThrow(() -> new ResourceNotFoundException("Address not found."));
        apply(address, request);
        if (request.defaultAddress()) {
            markOtherAddressesNonDefault(userId);
            address.setDefaultAddress(true);
        }
        return toResponse(address);
    }

    @Transactional
    public void delete(String email, Long addressId) {
        Long userId = requireUserId(email);
        Address address = addressRepository.findByIdAndUserId(addressId, userId)
            .orElseThrow(() -> new ResourceNotFoundException("Address not found."));
        if (orderRepository.existsByDeliveryAddress_Id(addressId)) {
            throw new ConflictException("This address is attached to an existing order and cannot be deleted.");
        }
        addressRepository.delete(address);
    }

    private void markOtherAddressesNonDefault(Long userId) {
        addressRepository.findAllByUserIdOrderByDefaultAddressDescCreatedAtDesc(userId).forEach(existing -> {
            existing.setDefaultAddress(false);
        });
        addressRepository.flush();
    }

    private void apply(Address address, AddressRequest request) {
        address.setRecipientName(request.recipientName().trim());
        address.setAddressLine1(request.addressLine1().trim());
        address.setAddressLine2(request.addressLine2() == null || request.addressLine2().isBlank() ? null : request.addressLine2().trim());
        address.setCity(request.city().trim());
        address.setRegion(request.region().trim());
        address.setPostalCode(request.postalCode().trim());
        address.setCountry(request.country().trim().toUpperCase());
        address.setPhone(request.phone().trim());
        address.setDefaultAddress(request.defaultAddress());
    }

    private Long requireUserId(String email) {
        return userRepository.findByEmailIgnoreCase(email)
            .orElseThrow(() -> new ResourceNotFoundException("User not found."))
            .getId();
    }

    private AddressResponse toResponse(Address address) {
        return new AddressResponse(
            address.getId(), address.getRecipientName(), address.getAddressLine1(), address.getAddressLine2(),
            address.getCity(), address.getRegion(), address.getPostalCode(), address.getCountry(),
            address.getPhone(), address.isDefaultAddress()
        );
    }
}
