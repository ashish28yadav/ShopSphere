package com.shopsphere.common.pricing;

import com.shopsphere.catalog.model.Product;
import java.math.BigDecimal;
import java.math.RoundingMode;

public final class PricingPolicy {
    public static final BigDecimal FREE_DELIVERY_THRESHOLD = new BigDecimal("50.00");
    public static final BigDecimal STANDARD_DELIVERY = new BigDecimal("6.95");
    public static final BigDecimal NO_TAX_RULE_CONFIGURED = BigDecimal.ZERO.setScale(2);

    private PricingPolicy() {
    }

    public static BigDecimal lineTotal(Product product, int quantity) {
        return product.getPrice().multiply(BigDecimal.valueOf(quantity)).setScale(2, RoundingMode.HALF_UP);
    }

    public static BigDecimal productSavings(Product product, int quantity) {
        return product.getOriginalPrice().subtract(product.getPrice())
            .max(BigDecimal.ZERO)
            .multiply(BigDecimal.valueOf(quantity))
            .setScale(2, RoundingMode.HALF_UP);
    }

    public static BigDecimal delivery(BigDecimal subtotal, int itemCount) {
        if (itemCount <= 0 || subtotal.compareTo(FREE_DELIVERY_THRESHOLD) >= 0) {
            return BigDecimal.ZERO.setScale(2);
        }
        return STANDARD_DELIVERY;
    }

    public static BigDecimal estimatedTotal(BigDecimal subtotal, BigDecimal delivery, BigDecimal tax) {
        return subtotal.add(delivery).add(tax).setScale(2, RoundingMode.HALF_UP);
    }
}
