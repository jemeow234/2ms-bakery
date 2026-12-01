// "Palaman" is the filling: plain breads versus ones with something inside or on top.
export type ProductCategory = 'without_palaman' | 'with_palaman'

export interface Product {
  id: string
  name: string
  description: string
  price: number
  category: ProductCategory
  image: string
  featured: boolean
  stock: number
  /** Hidden from the store and POS (unavailable), but not deleted. */
  hidden?: boolean
  ingredients?: string[]
}

export interface CartItem {
  product: Product
  quantity: number
}

export interface User {
  id: string
  email: string
  name: string
  phone?: string
  address?: string
  role: 'user' | 'staff' | 'admin'
}

export interface Order {
  id: string
  items: CartItem[]
  total: number
  customerName: string
  customerEmail: string
  customerPhone: string
  address: string
  deliveryType: 'delivery' | 'pickup'
  status: 'pending' | 'processing' | 'out_for_delivery' | 'completed' | 'cancelled'
  createdAt: string
  paymentMethod: 'cash' | 'gcash'
  distance?: number
  deliveryDate?: string
  deliverySession?: string
  // Why the customer cancelled, when they did.
  cancelReason?: string
  // Signed URL of the customer's GCash/InstaPay screenshot; admin reads only.
  paymentProofUrl?: string
}

export interface InventoryLog {
  id: string
  productId: string
  productName: string
  type: 'add' | 'remove' | 'sale' | 'adjustment'
  quantity: number
  previousStock: number
  newStock: number
  note?: string
  createdAt: string
}

export interface Announcement {
  id: string
  title: string
  message: string
  image?: string
  /** When customers start seeing it. */
  startsAt: string
  /** When it stops showing; absent means it stays up until deleted. */
  endsAt?: string
  createdAt: string
  createdBy: string
}

export interface OrderFeedback {
  id: string
  orderId: string
  userId: string
  rating: number
  comment: string
  createdAt: string
}
