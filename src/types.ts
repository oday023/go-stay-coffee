export type MenuCategoryId = string;

export type VisualVariant =
  | 'crepe-chocolate'
  | 'crepe-lotus'
  | 'crepe-fettuccine'
  | 'waffle-classic'
  | 'waffle-chocolate'
  | 'waffle-lotus'
  | 'waffle-pistachio'
  | 'pancake-chocolate'
  | 'pancake-lotus'
  | 'pancake-signature'
  | 'hot-espresso'
  | 'hot-conpanna'
  | 'hot-macchiato'
  | 'hot-latte'
  | 'hot-caramel-latte'
  | 'hot-mocha'
  | 'hot-caramel-mocha'
  | 'hot-irish-mocha'
  | 'hot-americano-black'
  | 'hot-americano-milk'
  | 'hot-nescafe-black'
  | 'hot-nescafe-milk'
  | 'iced-coffee'
  | 'iced-latte'
  | 'iced-latte-caramel'
  | 'iced-latte-irish'
  | 'iced-mocha'
  | 'iced-mocha-caramel'
  | 'iced-mocha-irish'
  | 'frappuccino'
  | 'iced-mochaccino'
  | 'iced-americano'
  | 'pineapple-latte'
  | 'shake-vanilla'
  | 'shake-strawberry'
  | 'shake-chocolate'
  | 'shake-lotus'
  | 'shake-oreo'
  | 'freeze'
  | 'frappe-caramel'
  | 'frappe-chocolate'
  | 'frappe-strawberry';

export interface MenuCategory {
  id: MenuCategoryId;
  label: string;
  description: string;
  sortOrder?: number;
}

export interface MenuItem {
  id: string;
  name: string;
  englishName?: string;
  category: MenuCategoryId;
  price: number;
  description: string;
  available: boolean;
  signature?: boolean;
  visual: VisualVariant;
  imageUrl?: string;
}

export type CafeStatusMode = 'auto' | 'open' | 'closed';

export interface CafeSettings {
  brandName: string;
  arabicName: string;
  statusMode: CafeStatusMode;
  hoursDisplay: string;
  hoursShort: string;
  openHour: number;
  closeHour: number;
  phone: string;
  whatsapp: string;
  address: string;
  city: string;
  instagram: string;
  email: string;
  deliveryFee: number;
  freeDeliveryThreshold: number;
}

export type OrderType = 'dine-in' | 'pickup' | 'delivery';

export interface CartItem {
  item: MenuItem;
  quantity: number;
}

export type PaymentMethod = 'cash' | 'card';

export type FulfillmentStatus = 'new' | 'preparing' | 'completed';

export interface OrderRecord {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  orderType: OrderType;
  tableNumber?: string;
  deliveryAddress?: string;
  paymentMethod: PaymentMethod;
  items: { id: string; name: string; price: number; quantity: number }[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  status: FulfillmentStatus;
  createdAt: string;
}

export interface ReservationDetails {
  code: string;
  fullName: string;
  phone: string;
  guests: number;
  date: string;
  time: string;
  seating: 'indoor' | 'outdoor';
  notes: string;
}

export interface ReservationRecord extends ReservationDetails {
  id: string;
  status: FulfillmentStatus;
  createdAt: string;
}
