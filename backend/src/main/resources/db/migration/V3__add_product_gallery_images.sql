INSERT INTO product_images (product_id, url, alt_text, display_order, created_at, updated_at)
SELECT gallery.product_id, gallery.url, gallery.alt_text, gallery.display_order, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM (VALUES
    (1, 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=1100&q=85', 'Headphones detail view', 1),
    (1, 'https://images.unsplash.com/photo-1484704849700-f032a568e944?auto=format&fit=crop&w=1100&q=85', 'Headphones alternate view', 2),
    (2, 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=1100&q=85', 'Crossbody bag detail view', 1),
    (2, 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=1100&q=85', 'Crossbody bag alternate view', 2),
    (3, 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1100&q=85', 'Ceramic lamp detail view', 1),
    (3, 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=1100&q=85', 'Ceramic lamp alternate view', 2),
    (4, 'https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=1100&q=85', 'Slow living book detail view', 1),
    (4, 'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=1100&q=85', 'Slow living book alternate view', 2),
    (5, 'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=1100&q=85', 'Cotton sneakers detail view', 1),
    (5, 'https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?auto=format&fit=crop&w=1100&q=85', 'Cotton sneakers alternate view', 2),
    (6, 'https://images.unsplash.com/photo-1498804103079-a6351b050096?auto=format&fit=crop&w=1100&q=85', 'Travel mug detail view', 1),
    (6, 'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?auto=format&fit=crop&w=1100&q=85', 'Travel mug alternate view', 2),
    (7, 'https://images.unsplash.com/photo-1589003077984-894e133d8960?auto=format&fit=crop&w=1100&q=85', 'Bluetooth speaker detail view', 1),
    (7, 'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=1100&q=85', 'Bluetooth speaker alternate view', 2),
    (8, 'https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?auto=format&fit=crop&w=1100&q=85', 'Knit throw detail view', 1),
    (8, 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1100&q=85', 'Knit throw alternate view', 2),
    (9, 'https://images.unsplash.com/photo-1517842645767-c639042777db?auto=format&fit=crop&w=1100&q=85', 'Journal set detail view', 1),
    (9, 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=1100&q=85', 'Journal set alternate view', 2),
    (10, 'https://images.unsplash.com/photo-1622560480654-d96214fdc887?auto=format&fit=crop&w=1100&q=85', 'Daypack detail view', 1),
    (10, 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=1100&q=85', 'Daypack alternate view', 2),
    (11, 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=1100&q=85', 'Charging station detail view', 1),
    (11, 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=1100&q=85', 'Charging station alternate view', 2),
    (12, 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=1100&q=85', 'Relaxed shirt detail view', 1),
    (12, 'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=1100&q=85', 'Relaxed shirt alternate view', 2)
) AS gallery(product_id, url, alt_text, display_order);
