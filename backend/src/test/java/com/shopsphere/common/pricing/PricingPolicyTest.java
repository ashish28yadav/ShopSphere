package com.shopsphere.common.pricing;

import static org.junit.jupiter.api.Assertions.assertEquals;

import com.shopsphere.catalog.model.Product;
import java.math.BigDecimal;
import org.junit.jupiter.api.Test;

class PricingPolicyTest {
    @Test
    void calculatesDiscountedLineTotalsAndSavingsWithDecimalMoney() {
        Product product = new Product();
        product.setPrice(new BigDecimal("19.99"));
        product.setOriginalPrice(new BigDecimal("24.50"));

        assertEquals(new BigDecimal("39.98"), PricingPolicy.lineTotal(product, 2));
        assertEquals(new BigDecimal("9.02"), PricingPolicy.productSavings(product, 2));
    }

    @Test
    void doesNotReportNegativeSavingsWhenSalePriceExceedsOriginalPrice() {
        Product product = new Product();
        product.setPrice(new BigDecimal("12.00"));
        product.setOriginalPrice(new BigDecimal("10.00"));

        assertEquals(new BigDecimal("0.00"), PricingPolicy.productSavings(product, 3));
    }

    @Test
    void chargesDeliveryBelowThresholdAndWaivesItAtThreshold() {
        assertEquals(new BigDecimal("6.95"), PricingPolicy.delivery(new BigDecimal("49.99"), 1));
        assertEquals(new BigDecimal("0.00"), PricingPolicy.delivery(new BigDecimal("50.00"), 2));
        assertEquals(new BigDecimal("0.00"), PricingPolicy.delivery(BigDecimal.ZERO, 0));
    }

    @Test
    void computesEstimatedTotalFromServerPricingComponents() {
        assertEquals(
            new BigDecimal("56.95"),
            PricingPolicy.estimatedTotal(new BigDecimal("50.00"), new BigDecimal("6.95"), new BigDecimal("0.00"))
        );
    }
}
