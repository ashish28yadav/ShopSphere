export type Category =
  | "Electronics"
  | "Fashion"
  | "Home"
  | "Books"
  | "Accessories";

export interface Product {
  id: number;
  title: string;
  category: Category;
  price: number;
  originalPrice: number;
  rating: number;
  reviewCount: number;
  delivery: string;
  image: string;
  badge?: string;
  brand?: string;
  description?: string;
  images?: string[];
  stock?: number;
  createdAt?: string;
  reviews?: ProductReview[];
}

export interface ProductReview {
  id: number;
  author: string;
  rating: number;
  date: string;
  title: string;
  body: string;
  verified: boolean;
}

const baseProducts: Product[] = [
  {
    id: 1,
    title: "Studio Wireless Noise-Cancelling Headphones",
    category: "Electronics",
    price: 89.99,
    originalPrice: 129.99,
    rating: 4.7,
    reviewCount: 2841,
    delivery: "Tomorrow, free delivery",
    image:
      "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=720&q=85",
    badge: "Bestseller",
  },
  {
    id: 2,
    title: "Everyday Leather Crossbody Bag",
    category: "Fashion",
    price: 54.0,
    originalPrice: 78.0,
    rating: 4.5,
    reviewCount: 936,
    delivery: "Free delivery this week",
    image:
      "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=720&q=85",
  },
  {
    id: 3,
    title: "Minimal Ceramic Table Lamp",
    category: "Home",
    price: 42.5,
    originalPrice: 59.0,
    rating: 4.8,
    reviewCount: 1204,
    delivery: "Tomorrow, free delivery",
    image:
      "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=720&q=85",
    badge: "Top rated",
  },
  {
    id: 4,
    title: "The Art of Slow Living",
    category: "Books",
    price: 18.49,
    originalPrice: 24.0,
    rating: 4.6,
    reviewCount: 517,
    delivery: "Free delivery on eligible orders",
    image:
      "https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=720&q=85",
  },
  {
    id: 5,
    title: "Classic Everyday Cotton Sneakers",
    category: "Fashion",
    price: 64.95,
    originalPrice: 89.95,
    rating: 4.4,
    reviewCount: 1680,
    delivery: "Tomorrow, free delivery",
    image:
      "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=720&q=85",
    badge: "Popular pick",
  },
  {
    id: 6,
    title: "Brew & Go Stainless Travel Mug",
    category: "Accessories",
    price: 24.99,
    originalPrice: 34.99,
    rating: 4.6,
    reviewCount: 732,
    delivery: "Free delivery this week",
    image:
      "https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?auto=format&fit=crop&w=720&q=85",
  },
  {
    id: 7,
    title: "Compact Bluetooth Speaker",
    category: "Electronics",
    price: 39.99,
    originalPrice: 55.0,
    rating: 4.5,
    reviewCount: 2190,
    delivery: "Tomorrow, free delivery",
    image:
      "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?auto=format&fit=crop&w=720&q=85",
    badge: "Great value",
  },
  {
    id: 8,
    title: "Soft Knit Throw Blanket",
    category: "Home",
    price: 36.0,
    originalPrice: 48.0,
    rating: 4.7,
    reviewCount: 648,
    delivery: "Free delivery this week",
    image:
      "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=720&q=85",
  },
  {
    id: 9,
    title: "Pocket Journal Set, 3 Pack",
    category: "Books",
    price: 14.95,
    originalPrice: 19.95,
    rating: 4.8,
    reviewCount: 394,
    delivery: "Free delivery on eligible orders",
    image:
      "https://images.unsplash.com/photo-1517842645767-c639042777db?auto=format&fit=crop&w=720&q=85",
  },
  {
    id: 10,
    title: "Water-Resistant Daypack",
    category: "Accessories",
    price: 48.0,
    originalPrice: 65.0,
    rating: 4.5,
    reviewCount: 1107,
    delivery: "Tomorrow, free delivery",
    image:
      "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=720&q=85",
    badge: "Bestseller",
  },
  {
    id: 11,
    title: "Smart Desk Charging Station",
    category: "Electronics",
    price: 32.99,
    originalPrice: 44.99,
    rating: 4.3,
    reviewCount: 582,
    delivery: "Free delivery this week",
    image:
      "https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=720&q=85",
  },
  {
    id: 12,
    title: "Linen Blend Relaxed Shirt",
    category: "Fashion",
    price: 39.0,
    originalPrice: 52.0,
    rating: 4.4,
    reviewCount: 803,
    delivery: "Tomorrow, free delivery",
    image:
      "https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=720&q=85",
  },
];

const brands = [
  "Northline Audio",
  "Morrow & Field",
  "Form & Found",
  "Open Leaf Press",
  "Daymark Goods",
  "Goodwell Supply",
  "Northline Audio",
  "Morrow & Field",
  "Open Leaf Press",
  "Daymark Goods",
  "Form & Found",
  "Morrow & Field",
];

const descriptions = [
  "Settle into your favorite sound with rich, balanced audio and comfortable over-ear cushions. Thoughtful noise control helps you focus at home, on the commute, or wherever the day takes you.",
  "A hands-free everyday companion in supple, responsibly sourced leather. An adjustable strap and considered pockets keep the essentials close without weighing you down.",
  "A warm, gentle glow meets a clean ceramic silhouette. This versatile table lamp brings a softer note to a bedside, reading nook, or favorite corner.",
  "A thoughtful guide to slowing down, making room, and finding meaning in the everyday. A lovely addition to your own shelf or a considered gift for someone special.",
  "An easy-to-wear canvas sneaker designed for long days and repeat outings. A cushioned footbed and simple, versatile profile make it a natural daily favorite.",
  "Your favorite drink, at just the right temperature. This double-wall stainless travel mug is easy to carry, easy to clean, and ready for the morning commute.",
  "Room-filling sound in a compact, easy-to-carry design. Pair your devices in seconds and enjoy clear audio at home, outside, or wherever friends gather.",
  "Settle in with a soft, breathable knit throw that adds an inviting layer to a sofa or bed. An everyday essential for slow mornings and cool evenings.",
  "Make space for your thoughts with three pocket-sized journals made for lists, sketches, plans, and the ideas that show up along the way.",
  "A light, water-resistant daypack with room for daily essentials. Comfortable straps and smart organization make it a reliable partner for commutes and weekends.",
  "A tidy home for the devices you reach for every day. This compact charging station keeps your desk clear and your essentials close at hand.",
  "An easy, relaxed shirt in a breathable linen blend. Wear it open over a tee or buttoned up for a polished look that still feels like you.",
];

const alternateImages = [
  "photo-1608043152269-423dbba4e7e1",
  "photo-1553062407-98eeb64c6a62",
  "photo-1616486338812-3dadae4b4ace",
  "photo-1507842217343-583bb7270b66",
  "photo-1483985988355-763728e1935b",
  "photo-1498804103079-a6351b050096",
  "photo-1505740420928-5e560c06d30e",
  "photo-1600210492486-724fe5c67fb0",
  "photo-1517842645767-c639042777db",
  "photo-1523275335684-37898b6baf30",
  "photo-1496181133206-80ce9b88a853",
  "photo-1598033129183-c4f50c736f10",
];

export const products: Product[] = baseProducts.map((product, index) => ({
  ...product,
  brand: brands[index],
  description: descriptions[index],
  images: [
    product.image,
    `https://images.unsplash.com/${alternateImages[index]}?auto=format&fit=crop&w=1100&q=85`,
    `https://images.unsplash.com/${alternateImages[(index + 5) % alternateImages.length]}?auto=format&fit=crop&w=1100&q=85`,
  ],
  stock: [24, 8, 16, 42, 0, 31, 12, 19, 27, 6, 14, 11][index],
  createdAt: new Date(Date.UTC(2026, 8, 1 + index * 4)).toISOString(),
  reviews: [
    {
      id: product.id * 10 + 1,
      author: ["Taylor M.", "Morgan R.", "Jamie L."][index % 3],
      rating: Math.min(5, Math.round(product.rating)),
      date: "October 18, 2025",
      title: ["A lovely everyday upgrade", "Exactly what I hoped for", "Worth every penny"][index % 3],
      body: `I've been using the ${product.title.toLowerCase()} for a few weeks now and it has quickly become part of my routine. The quality feels thoughtful and it arrived right on time.`,
      verified: true,
    },
    {
      id: product.id * 10 + 2,
      author: ["Casey P.", "Alex W.", "Riley K."][index % 3],
      rating: Math.max(3, Math.round(product.rating) - 1),
      date: "September 29, 2025",
      title: "Good quality and thoughtful details",
      body: "A well-made product with useful details. It looks just like the photos and has been working beautifully so far.",
      verified: true,
    },
    {
      id: product.id * 10 + 3,
      author: ["Sam D.", "Avery N.", "Drew S."][index % 3],
      rating: 5,
      date: "September 10, 2025",
      title: "Would happily recommend",
      body: "A great find. The materials and finish are even nicer than expected, and the delivery was quick.",
      verified: false,
    },
  ],
}));

export const categories: {
  name: Category;
  description: string;
  image: string;
}[] = [
  {
    name: "Electronics",
    description: "Smart finds for every day",
    image:
      "https://images.unsplash.com/photo-1498049794561-7780e7231661?auto=format&fit=crop&w=800&q=85",
  },
  {
    name: "Fashion",
    description: "Your style, your story",
    image:
      "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=800&q=85",
  },
  {
    name: "Home",
    description: "Make room for good living",
    image:
      "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=800&q=85",
  },
  {
    name: "Books",
    description: "A little more to get lost in",
    image:
      "https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=800&q=85",
  },
  {
    name: "Accessories",
    description: "The details make the day",
    image:
      "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=85",
  },
];
