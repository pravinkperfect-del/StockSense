import axios from 'axios'

export const api = axios.create({ baseURL: (import.meta.env.VITE_API_URL || 'http://localhost:8000').replace(/\/+$/, '') + '/api' })

export const toUi = p => ({ ...p, price: `₹${p.price.toLocaleString('en-IN')}`, minStock: p.reorder_level })

export const toApi = p => ({
  name: p.name.trim(), sku: p.sku.trim(), category: p.category,
  price: Number(p.price), stock: p.stock, reorder_level: p.minStock,
  lead_time_days: p.lead_time_days ?? 7,
})
