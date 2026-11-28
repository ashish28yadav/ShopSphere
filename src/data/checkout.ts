export interface DeliveryAddress {
  id: string;
  fullName: string;
  street: string;
  unit?: string;
  city: string;
  region: string;
  postalCode: string;
  phone: string;
}

export const initialAddresses: DeliveryAddress[] = [
  {
    id: "home",
    fullName: "Jordan Davis",
    street: "284 Willow Creek Lane",
    unit: "Apartment 3B",
    city: "Portland",
    region: "OR",
    postalCode: "97205",
    phone: "(503) 555-0142",
  },
  {
    id: "work",
    fullName: "Jordan Davis",
    street: "610 Market Street",
    unit: "Suite 420",
    city: "Portland",
    region: "OR",
    postalCode: "97209",
    phone: "(503) 555-0142",
  },
];

export const paymentMethods = [
  { id: "card", name: "Credit or debit card", detail: "Visa ending in 4242", icon: "card" },
  { id: "wallet", name: "Digital wallet", detail: "A secure wallet payment", icon: "wallet" },
  { id: "delivery", name: "Pay on delivery", detail: "Pay when your order arrives", icon: "delivery" },
] as const;

export type PaymentMethodId = (typeof paymentMethods)[number]["id"];
