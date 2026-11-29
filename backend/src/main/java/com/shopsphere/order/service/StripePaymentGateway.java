package com.shopsphere.order.service;

import com.shopsphere.common.exception.PaymentProviderException;
import com.stripe.Stripe;
import com.stripe.exception.StripeException;
import com.stripe.model.Event;
import com.stripe.model.PaymentIntent;
import com.stripe.net.RequestOptions;
import com.stripe.param.PaymentIntentCreateParams;
import com.stripe.net.Webhook;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
public class StripePaymentGateway {
    private final String secretKey;
    private final String publishableKey;
    private final String webhookSecret;
    private final String currency;

    public StripePaymentGateway(
        @Value("${app.stripe.secret-key:}") String secretKey,
        @Value("${app.stripe.publishable-key:}") String publishableKey,
        @Value("${app.stripe.webhook-secret:}") String webhookSecret,
        @Value("${app.stripe.currency:inr}") String currency
    ) {
        this.secretKey = secretKey;
        this.publishableKey = publishableKey;
        this.webhookSecret = webhookSecret;
        this.currency = currency.toLowerCase(java.util.Locale.ROOT);
        if (!"inr".equals(this.currency)) {
            throw new IllegalArgumentException("ShopSphere pricing currently supports INR only.");
        }
    }

    public PaymentIntent createIntent(long amountMinor, Long orderId, Long paymentId, String idempotencyKey) throws StripeException {
        requireTestKeys();
        Stripe.apiKey = secretKey;
        PaymentIntentCreateParams params = PaymentIntentCreateParams.builder()
            .setAmount(amountMinor)
            .setCurrency(currency)
            .setAutomaticPaymentMethods(
                PaymentIntentCreateParams.AutomaticPaymentMethods.builder().setEnabled(true).build()
            )
            .putMetadata("shopsphere_order_id", orderId.toString())
            .putMetadata("shopsphere_payment_id", paymentId.toString())
            .setDescription("ShopSphere order " + orderId)
            .build();
        RequestOptions options = RequestOptions.builder().setIdempotencyKey(idempotencyKey).build();
        return PaymentIntent.create(params, options);
    }

    public PaymentIntent retrieveIntent(String paymentIntentId) throws StripeException {
        requireTestKeys();
        Stripe.apiKey = secretKey;
        return PaymentIntent.retrieve(paymentIntentId);
    }

    public PaymentIntent cancelIntent(String paymentIntentId) throws StripeException {
        requireTestKeys();
        Stripe.apiKey = secretKey;
        return PaymentIntent.retrieve(paymentIntentId).cancel();
    }

    public Event verifyWebhook(String payload, String signature) {
        if (webhookSecret.isBlank() || !webhookSecret.startsWith("whsec_")) {
            throw new PaymentProviderException("Stripe webhook signing is not configured for test mode.");
        }
        try {
            return Webhook.constructEvent(payload, signature, webhookSecret);
        } catch (com.stripe.exception.SignatureVerificationException | IllegalArgumentException exception) {
            throw new InvalidStripeWebhookException(exception);
        }
    }

    public String publishableKey() {
        requireTestKeys();
        return publishableKey;
    }

    public String currency() {
        return currency;
    }

    private void requireTestKeys() {
        if (!secretKey.startsWith("sk_test_") || !publishableKey.startsWith("pk_test_")) {
            throw new PaymentProviderException(
                "Stripe test-mode keys are not configured. Set STRIPE_SECRET_KEY and STRIPE_PUBLISHABLE_KEY in backend/.env, then restart the API."
            );
        }
    }

    public static class InvalidStripeWebhookException extends RuntimeException {
        public InvalidStripeWebhookException(Throwable cause) {
            super("Stripe webhook signature verification failed.", cause);
        }
    }
}
