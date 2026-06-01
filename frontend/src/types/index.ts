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
  status: 'draft' | 'pending_approval' | 'approved' | 'ordered' | 'partially_received' | 'completed' | 'cancelled'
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

export interface Vendor extends Supplier {
  gst_number: string
  rating: number
  is_active: boolean
  updated_at: string
}

export interface GRN {
  id: number
  grn_number: string
  purchase_order: number
  po_number: string
  warehouse: number
  warehouse_name: string
  received_date: string
  notes: string
  created_by: number
  created_by_name: string
  created_at: string
  items: GRNItem[]
}

export interface GRNItem {
  id: number
  grn: number
  po_item: number
  product: number
  product_name: string
  quantity_received: number
  quantity_accepted: number
  quantity_rejected: number
  batch_number: string
  expiry_date: string | null
  unit_cost: string
}

export interface StockBatch {
  id: number
  product: number
  product_name: string
  product_sku: string
  warehouse: number
  warehouse_name: string
  batch_number: string
  expiry_date: string | null
  quantity: number
  cost_price: string
  status: 'available' | 'reserved' | 'damaged' | 'expired'
  received_date: string
}

export interface StockMovement {
  id: number
  product: number
  product_name: string
  warehouse: number
  warehouse_name: string
  batch: number | null
  movement_type: string
  quantity_change: number
  reference_type: string
  reference_id: number | null
  notes: string
  created_by: number
  created_at: string
}

export interface ActivityLog {
  id: number
  user: number
  action_type: string
  model_name: string
  object_id: number
  object_repr: string
  details: Record<string, unknown>
  created_at: string
}

export interface PaginatedResponse<T> {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}
