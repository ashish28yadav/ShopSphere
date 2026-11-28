INSERT INTO categories (id, name, slug, description, active, created_at, updated_at) VALUES
    (1, 'Electronics', 'electronics', 'Smart finds for every day', TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (2, 'Fashion', 'fashion', 'Your style, your story', TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (3, 'Home', 'home', 'Make room for good living', TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (4, 'Books', 'books', 'A little more to get lost in', TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (5, 'Accessories', 'accessories', 'The details make the day', TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

INSERT INTO products
    (id, sku, name, description, brand, price, original_price, category_id, stock_quantity, rating, review_count, active, created_at, updated_at)
VALUES
    (1, 'SS-AUD-001', 'Studio Wireless Noise-Cancelling Headphones', 'Settle into your favorite sound with rich, balanced audio and comfortable over-ear cushions. Thoughtful noise control helps you focus at home, on the commute, or wherever the day takes you.', 'Northline Audio', 89.99, 129.99, 1, 24, 4.70, 2841, TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (2, 'SS-FAS-002', 'Everyday Leather Crossbody Bag', 'A hands-free everyday companion in supple, responsibly sourced leather. An adjustable strap and considered pockets keep the essentials close without weighing you down.', 'Morrow & Field', 54.00, 78.00, 2, 8, 4.50, 936, TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (3, 'SS-HOM-003', 'Minimal Ceramic Table Lamp', 'A warm, gentle glow meets a clean ceramic silhouette. This versatile table lamp brings a softer note to a bedside, reading nook, or favorite corner.', 'Form & Found', 42.50, 59.00, 3, 16, 4.80, 1204, TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (4, 'SS-BOK-004', 'The Art of Slow Living', 'A thoughtful guide to slowing down, making room, and finding meaning in the everyday. A lovely addition to your own shelf or a considered gift for someone special.', 'Open Leaf Press', 18.49, 24.00, 4, 42, 4.60, 517, TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (5, 'SS-FAS-005', 'Classic Everyday Cotton Sneakers', 'An easy-to-wear canvas sneaker designed for long days and repeat outings. A cushioned footbed and simple, versatile profile make it a natural daily favorite.', 'Daymark Goods', 64.95, 89.95, 2, 0, 4.40, 1680, TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (6, 'SS-ACC-006', 'Brew & Go Stainless Travel Mug', 'Your favorite drink, at just the right temperature. This double-wall stainless travel mug is easy to carry, easy to clean, and ready for the morning commute.', 'Goodwell Supply', 24.99, 34.99, 5, 31, 4.60, 732, TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (7, 'SS-AUD-007', 'Compact Bluetooth Speaker', 'Room-filling sound in a compact, easy-to-carry design. Pair your devices in seconds and enjoy clear audio at home, outside, or wherever friends gather.', 'Northline Audio', 39.99, 55.00, 1, 12, 4.50, 2190, TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (8, 'SS-HOM-008', 'Soft Knit Throw Blanket', 'Settle in with a soft, breathable knit throw that adds an inviting layer to a sofa or bed. An everyday essential for slow mornings and cool evenings.', 'Morrow & Field', 36.00, 48.00, 3, 19, 4.70, 648, TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (9, 'SS-BOK-009', 'Pocket Journal Set, 3 Pack', 'Make space for your thoughts with three pocket-sized journals made for lists, sketches, plans, and the ideas that show up along the way.', 'Open Leaf Press', 14.95, 19.95, 4, 27, 4.80, 394, TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (10, 'SS-ACC-010', 'Water-Resistant Daypack', 'A light, water-resistant daypack with room for daily essentials. Comfortable straps and smart organization make it a reliable partner for commutes and weekends.', 'Daymark Goods', 48.00, 65.00, 5, 6, 4.50, 1107, TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (11, 'SS-ELE-011', 'Smart Desk Charging Station', 'A tidy home for the devices you reach for every day. This compact charging station keeps your desk clear and your essentials close at hand.', 'Form & Found', 32.99, 44.99, 1, 14, 4.30, 582, TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    (12, 'SS-FAS-012', 'Linen Blend Relaxed Shirt', 'An easy, relaxed shirt in a breathable linen blend. Wear it open over a tee or buttoned up for a polished look that still feels like you.', 'Morrow & Field', 39.00, 52.00, 2, 11, 4.40, 803, TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

INSERT INTO product_images (product_id, url, alt_text, display_order, created_at, updated_at)
SELECT id, image_url, name, 0, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM (VALUES
    (1, 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1100&q=85', 'Studio Wireless Noise-Cancelling Headphones'),
    (2, 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=1100&q=85', 'Everyday Leather Crossbody Bag'),
    (3, 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=1100&q=85', 'Minimal Ceramic Table Lamp'),
    (4, 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=1100&q=85', 'The Art of Slow Living'),
    (5, 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=1100&q=85', 'Classic Everyday Cotton Sneakers'),
    (6, 'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?auto=format&fit=crop&w=1100&q=85', 'Brew & Go Stainless Travel Mug'),
    (7, 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=1100&q=85', 'Compact Bluetooth Speaker'),
    (8, 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1100&q=85', 'Soft Knit Throw Blanket'),
    (9, 'https://images.unsplash.com/photo-1517842645767-c639042777db?auto=format&fit=crop&w=1100&q=85', 'Pocket Journal Set, 3 Pack'),
    (10, 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=1100&q=85', 'Water-Resistant Daypack'),
    (11, 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=1100&q=85', 'Smart Desk Charging Station'),
    (12, 'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=1100&q=85', 'Linen Blend Relaxed Shirt')
) AS seeded_images(id, image_url, name);

SELECT setval(pg_get_serial_sequence('categories', 'id'), (SELECT MAX(id) FROM categories), TRUE);
SELECT setval(pg_get_serial_sequence('products', 'id'), (SELECT MAX(id) FROM products), TRUE);
SELECT setval(pg_get_serial_sequence('product_images', 'id'), (SELECT MAX(id) FROM product_images), TRUE);
