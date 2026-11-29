ALTER TABLE orders
    ADD COLUMN delivery_recipient_name VARCHAR(120),
    ADD COLUMN delivery_address_line1 VARCHAR(180),
    ADD COLUMN delivery_address_line2 VARCHAR(180),
    ADD COLUMN delivery_city VARCHAR(100),
    ADD COLUMN delivery_region VARCHAR(100),
    ADD COLUMN delivery_postal_code VARCHAR(20),
    ADD COLUMN delivery_country VARCHAR(2),
    ADD COLUMN delivery_phone VARCHAR(32);

UPDATE orders o
SET delivery_recipient_name = a.recipient_name,
    delivery_address_line1 = a.address_line1,
    delivery_address_line2 = a.address_line2,
    delivery_city = a.city,
    delivery_region = a.region,
    delivery_postal_code = a.postal_code,
    delivery_country = a.country,
    delivery_phone = a.phone
FROM addresses a
WHERE o.address_id = a.id;

ALTER TABLE orders
    ALTER COLUMN delivery_recipient_name SET NOT NULL,
    ALTER COLUMN delivery_address_line1 SET NOT NULL,
    ALTER COLUMN delivery_city SET NOT NULL,
    ALTER COLUMN delivery_region SET NOT NULL,
    ALTER COLUMN delivery_postal_code SET NOT NULL,
    ALTER COLUMN delivery_country SET NOT NULL,
    ALTER COLUMN delivery_phone SET NOT NULL;
