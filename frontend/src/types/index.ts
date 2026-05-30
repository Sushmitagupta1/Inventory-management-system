export interface Category {
  id: number
  name: string
  parent: number | null
  created_at: string
  updated_at: string
}

export interface Product {
  id: number
  name: string
  sku: string
  description: string
  unit: string
  price: string
  category: number | null
  category_name: string | null
  created_at: string
  updated_at: string
}

export interface Warehouse {
  id: number
  name: string
  location: string
  created_at: string
}

export interface Stock {
  id: number
  product: number
  product_name: string
  product_sku: string
  warehouse: number
  warehouse_name: string
  quantity: number
  reorder_level: number
  updated_at: string
}

export interface Supplier {
  id: number
  name: string
  contact_person: string
  email: string
  phone: string
  address: string
  created_at: string
}

export interface PurchaseOrder {
  id: number
  po_number: string
  supplier: number
  supplier_name: string
  order_date: string
  status: 'draft' | 'submitted' | 'received' | 'cancelled'
  total: string
  notes: string
  created_by: number | null
  created_at: string
  items: PurchaseOrderItem[]
}

export interface PurchaseOrderItem {
  id: number
  product: number
  product_name: string
  quantity: number
  unit_price: string
}

export interface SalesOrder {
  id: number
  so_number: string
  customer_name: string
  customer_email: string
  order_date: string
  status: 'draft' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled'
  total: string
  notes: string
  created_by: number | null
  created_at: string
  items: SalesOrderItem[]
}

export interface SalesOrderItem {
  id: number
  product: number
  product_name: string
  quantity: number
  unit_price: string
}

export interface Barcode {
  id: number
  product: number
  product_name: string
  code: string
  format: 'code128' | 'qr'
  image: string
  created_at: string
}

export interface PaginatedResponse<T> {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}
