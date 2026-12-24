import { useState, useEffect } from 'react'
import { api, toUi, toApi } from './api'
import { Search, Bell, Plus, Pencil, Trash2, LogOut } from 'lucide-react'
import { isSignedIn, logout } from './auth'

import {
  LayoutDashboard,
  Package,
  ChartNoAxesCombined,
  Settings,
  ArrowUpRight,
  ArrowDownRight,
  AlertTriangle,
  Boxes,
  DollarSign,
  ShoppingCart,
} from 'lucide-react'

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts'

import './App.css'
import './extra.css'
import Login from './pages/Login'
import Forecasting from './pages/Forecasting'
import Analytics from './pages/Analytics'
import Alerts from './pages/Alerts'
import Records from './pages/Records'
import SettingsPage from './pages/Settings'
import { useSettings } from './useSettings'
import './settings.css'
 
const navItems = [
  { name: 'Dashboard', icon: LayoutDashboard },
  { name: 'Inventory', icon: Package },
  { name: 'Forecasting', icon: ChartNoAxesCombined },
  { name: 'Analytics', icon: ChartNoAxesCombined },
  { name: 'Alerts', icon: Bell },
  { name: 'Records', icon: ShoppingCart },
]

function App() {
  const [products, setProducts] = useState([])
  const { settings, saveSettings } = useSettings()
  const initials = settings.name.trim().split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase() || 'U'
  const [salesData, setSalesData] = useState([])
 
  const [productsSold, setProductsSold] = useState(0)
  const [saleProduct, setSaleProduct] = useState(null)
  const [saleQty, setSaleQty] = useState('1')

  const handleRecordSale = async (e) => {
    e.preventDefault()
    const product = saleProduct
    setSaleProduct(null) // closes first, so a double click cannot record twice
    await send(() => api.post('/sales', { product_id: product.id, quantity: Number(saleQty) }))
  }
  const [totalProductsSold, setTotalProductsSold] = useState(0)
  const [totalProductsRestocked, setTotalProductsRestocked] = useState(0)
  const [dashboardChanges, setDashboardChanges] = useState({})

  const reload = async () => {
    const [p, d] = await Promise.all([
      api.get('/products'),
      api.get('/dashboard')
    ])

    setProducts(p.data.map(toUi))
    setTotalProductsSold(Number(d.data.products_sold ?? 0))
    setTotalProductsRestocked(Number(d.data.products_restocked ?? 0))
    setDashboardChanges(d.data.changes ?? {})
    setSalesData(
      (d.data.chart ?? []).map(c => ({
        ...c,
        month: new Date(c.month + '-01').toLocaleString('en', {
          month: 'short'
        })
      }))
    )
  }
  const send = async (request) => {
    try { await request(); await reload() }
    catch (err) { alert(err.response?.data?.detail?.toString() || 'Cannot reach the backend. Is it running?') }
  }
  useEffect(() => { send(async () => {}) }, [])

  const [activePage, setActivePage] = useState('Dashboard')
  const [searchTerm, setSearchTerm] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [showDuplicateModal, setShowDuplicateModal] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [productToDelete, setProductToDelete] = useState(null)
  const [closingPopup, setClosingPopup] = useState(null)
  const [isAuth, setIsAuth] = useState(isSignedIn)
  const handleLogin = () => setIsAuth(true)

  const handleLogout = async () => {
  await logout()
  setIsAuth(false)
  setActivePage('Dashboard')
  }

  const handleRestock = (sku, qty = 50) => {
    const product = products.find(p => p.sku === sku)
    if (product) send(() => api.post('/restock', { product_id: product.id, quantity: qty }))
  }
  const formatChange = (value) => {
    if (value === null || value === undefined) return 'No previous data'

    const percentage = Number(value)
   const arrow = percentage > 0 ? '↑' : percentage < 0 ? '↓' : ''

    return `${arrow} ${Math.abs(percentage).toFixed(1)}% compared to last month`
  }
  const totalProducts = products.length

  const totalInventoryValue = products.reduce((total, product) => {
    const price = Number(String(product.price).replace(/[₹,]/g, ''))
    return total + price * product.stock
  }, 0)

  const lowStockProducts = products.filter(product => product.status !== 'In Stock')

  const filteredProducts = products.filter(product => {
    const matchesSearch =
      product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.sku.toLowerCase().includes(searchTerm.toLowerCase())

    const matchesCategory = categoryFilter === 'All' || product.category === categoryFilter
    const matchesStatus = statusFilter === 'All' || product.status === statusFilter

    return matchesSearch && matchesCategory && matchesStatus
  })

  const [showModal, setShowModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [editingProduct, setEditingProduct] = useState(null)
  const [newProduct, setNewProduct] = useState({
    name: '',
    sku: '',
    category: 'Electronics',
    stock: '',
    price: '',
    minStock: String(settings.defaultMinStock),
  })

  useEffect(() => {
    setNewProduct(p => ({ ...p, minStock: String(settings.defaultMinStock) }))
  }, [settings.defaultMinStock])

  const handleAddProduct = (e) => {
    e.preventDefault()

    const stock = Number(newProduct.stock)
    const minStock = Number(newProduct.minStock)

    if (!newProduct.name.trim() || !newProduct.sku.trim() ||
        !newProduct.price.trim() || !Number.isInteger(stock) ||
        stock < 0 || !Number.isInteger(minStock) || minStock < 0) {
      alert('Please enter valid product details.')
      return
    }

    if (products.some(p => p.sku.toLowerCase() === newProduct.sku.trim().toLowerCase())) {
      setShowDuplicateModal(true)
      return
    }

    send(() => api.post('/products', toApi({ ...newProduct, stock, minStock })))

    setNewProduct({
      name: '',
      sku: '',
      category: 'Electronics',
      stock: '',
      price: '',
      minStock: String(settings.defaultMinStock),
    })

    closePopup('add', () => setShowModal(false))
  }

  const handleDeleteProduct = (product) => {
    setProductToDelete(product)
    setShowDeleteModal(true)
  }

  const handleConfirmDelete = () => {
    if (!productToDelete) return

    send(() => api.delete(`/products/${productToDelete.id}`))

    setShowDeleteModal(false)
    setProductToDelete(null)
  }

  const handleCloseDeleteModal = () => {
    setShowDeleteModal(false)
    setProductToDelete(null)
  }

  const handleEditProduct = (product) => {
    setEditingProduct({
      ...product,
      originalSku: product.sku,
      price: String(product.price).replace(/[₹,]/g, ''),
      minStock: product.minStock ?? 10
    })

    setShowEditModal(true)
  }

  const handleCloseEditModal = () => {
    setShowEditModal(false)
    setEditingProduct(null)
  }

  const closePopup = (popupName, closeAction) => {
    setClosingPopup(popupName)

    setTimeout(() => {
      closeAction()
      setClosingPopup(null)
    }, 250)
  }

  const handleUpdateProduct = (e) => {
    e.preventDefault()

    if (!editingProduct) return

    const stock = Number(editingProduct.stock)
    const price = Number(editingProduct.price)
    const minStock = Number(editingProduct.minStock)

    if (
      !editingProduct.name.trim() ||
      !editingProduct.sku.trim() ||
      !Number.isInteger(stock) ||
      stock < 0 ||
      !Number.isFinite(price) ||
      price < 0 ||
      !Number.isInteger(minStock) ||
      minStock < 0
    ) {
      alert('Please enter valid product details.')
      return
    }

    const duplicateSku = products.some(
      product =>
        product.sku.toLowerCase() === editingProduct.sku.trim().toLowerCase() &&
        product.sku !== editingProduct.originalSku
    )

    if (duplicateSku) {
      setShowDuplicateModal(true)
      return
    }

    send(() => api.put(`/products/${editingProduct.id}`, toApi({ ...editingProduct, stock, price, minStock })))


    closePopup('edit', handleCloseEditModal)
  }

  if (!isAuth) return <Login onLogin={handleLogin} />

  return (
    <div className="app-layout">

      {/* SIDEBAR */}
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon"><Boxes size={24} /></div>
          <div>
            <h2>StockSense</h2>
            <span>{settings.companyName || 'SMART INVENTORY'}</span>
          </div>
        </div>

        <div className="nav-label">WORKSPACE</div>

        <nav className="navigation">
          {navItems.map((item) => {
            const Icon = item.icon

            return (
              <button
                key={item.name}
                className={`nav-item ${activePage === item.name ? 'active' : ''}`}
                onClick={() => setActivePage(item.name)}
                type="button"
              >
                {!(item.name === 'Alerts' && lowStockProducts.length === 0) && (
  <Icon size={19} />
)}

<span>{item.name}</span>

{item.name === 'Alerts' && settings.showBadge && lowStockProducts.length > 0 && (
  <span className="nav-badge">{lowStockProducts.length}</span>
)}
              </button>
            )
          })}
        </nav>

        <div className="sidebar-bottom">
          <button
            type="button"
            className={`nav-item ${activePage === 'Settings' ? 'active' : ''}`}
            onClick={() => setActivePage('Settings')}
          >
            <Settings size={19} />
            <span>Settings</span>
          </button>

          <div className="profile">
            <div className="avatar">{initials}</div>
            <div>
              <strong>{settings.name}</strong>
              <span>{settings.role}</span>
            </div>
          </div>

          <button type="button" className="logout-button" onClick={handleLogout}>
            <LogOut size={16} /> Log out
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="main-content">

        <header className="topbar">
          <div>
            <span className="breadcrumb">
              Workspace / {activePage}
            </span>
            <h1>{activePage}</h1>
          </div>

          <div className="top-actions">
            <div className="search-box">
              <Search size={17} />
              <input
                type="text"
                placeholder="Search anything..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              <span>⌘ K</span>
            </div>

            <button className="icon-button" onClick={() => setActivePage('Alerts')}>
              <Bell size={19} />
              {settings.showDot && <span className="notification-dot"></span>}
            </button>

            <div className="top-avatar">{initials}</div>
          </div>
        </header>

        {/* DASHBOARD PAGE */}
        {activePage === 'Dashboard' && (
          <>
            <section className="welcome-section">
              <div>
                <h2>Good morning, {settings.name.trim().split(/\s+/)[0]} 👋</h2>
                <p>Here's what's happening with your inventory today.</p>
              </div>

              <button className="primary-button" onClick={() => setShowModal(true)}>
                <Plus size={18} />
                Add Product
              </button>
            </section>

            {/* STATISTICS */}
            <section
              className="stats-grid"
              style={{ gridTemplateColumns: 'repeat(5, minmax(0, 1fr))' }}
            >
              <div className="stat-card">
                <div className="stat-top">
                  <span>Total Products</span>
                  <div className="stat-icon purple"><Package size={20} /></div>
                </div>
                <h2>{totalProducts.toLocaleString('en-IN')}</h2>
                <div className="stat-change">
                  <span>{formatChange(dashboardChanges.total_products)}</span>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-top">
                  <span>Total Inventory Value</span>
                  <div className="stat-icon blue"><DollarSign size={20} /></div>
                </div>
                <h2>₹{totalInventoryValue.toLocaleString('en-IN')}</h2>
                <div className="stat-change">
                  <span>{formatChange(dashboardChanges.inventory_value)}</span>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-top">
                  <span>Products Sold</span>
                  <div className="stat-icon green"><ShoppingCart size={20} /></div>
                </div>
                <h2>{totalProductsSold.toLocaleString('en-IN')}</h2>
                <div className="stat-change">
                  <span>{formatChange(dashboardChanges.products_sold)}</span>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-top">
                  <span>Low Stock Items</span>
                  <div className="stat-icon orange"><AlertTriangle size={20} /></div>
                </div>
                <h2>{lowStockProducts.length}</h2>
                <div className="stat-change">
                  <span>{formatChange(dashboardChanges.low_stock_items)}</span>
                </div>
              </div>

              <div className="stat-card">
                <div className="stat-top">
                  <span>Units Restocked</span>
                  <div className="stat-icon green"><Package size={20} /></div>
                </div>
                <h2>{totalProductsRestocked.toLocaleString('en-IN')}</h2>
                <div className="stat-change">
                  <span>Total units replenished</span>
                </div>
              </div>
            </section>

            {/* CHART AND ALERTS */}
            <section className="middle-grid">

              <div className="panel chart-panel">
                <div className="panel-header">
                  <div>
                    <h3>Inventory Overview</h3>
                    <p>Sales, restocks and stock performance over time</p>
                  </div>
                  <select defaultValue="7months">
                    <option value="7months">Last 7 months</option>
                    <option value="year">This year</option>
                  </select>
                </div>

                <div className="chart-legend">
  <span><i className="legend-dot sales-dot"></i> Sales</span>
  <span><i className="legend-dot restock-dot"></i> Restocks</span>
  <span><i className="legend-dot stock-dot"></i> Stock</span>
</div>
                <div className="chart-container">
                  <ResponsiveContainer width="100%" height="100%">
<AreaChart data={salesData}>
  <defs>
    <linearGradient id="salesGradient" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#F97316" stopOpacity={0.3} />
      <stop offset="95%" stopColor="#F97316" stopOpacity={0} />
    </linearGradient>

    <linearGradient id="stockGradient" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#A3A3A3" stopOpacity={0.2} />
      <stop offset="95%" stopColor="#A3A3A3" stopOpacity={0} />
    </linearGradient>
  </defs>

  <CartesianGrid
    stroke="#404040"
    strokeDasharray="4 4"
    vertical={false}
  />

  <XAxis
    dataKey="month"
    stroke="#A3A3A3"
    tickLine={false}
    axisLine={false}
  />

  <YAxis
    stroke="#A3A3A3"
    tickLine={false}
    axisLine={false}
  />

  <Tooltip
    contentStyle={{
      background: '#262626',
      border: '1px solid #404040',
      borderRadius: '10px',
      color: '#FAFAFA'
    }}
  />

  <Area
    type="monotone"
    dataKey="sales"
    stroke="#F97316"
    fill="url(#salesGradient)"
    strokeWidth={2.5}
  />

  <Area
    type="monotone"
    dataKey="restocks"
    stroke="#22C55E"
    fill="none"
    strokeWidth={2.5}
  />

  <Area
    type="monotone"
    dataKey="stock"
    stroke="#A3A3A3"
    fill="url(#stockGradient)"
    strokeWidth={2.5}
  />
</AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="panel alerts-panel">
                <div className="panel-header">
                  <div>
                    <h3>Stock Alerts</h3>
                    <p>Products that need attention</p>
                  </div>
                  <span className="alert-count">{lowStockProducts.length} Alerts</span>
                </div>

                {lowStockProducts.length === 0 ? (
                  <p>No stock alerts. All products are sufficiently stocked.</p>
                ) : (
                  lowStockProducts.map(product => (
                    <div className="alert-item" key={product.sku}>
                      <div className="alert-icon orange">
                        <AlertTriangle size={18} />
                      </div>

                      <div>
                        <strong>{product.name}</strong>
                        <p>Only {product.stock} units remaining</p>
                        <span className={product.status === 'Critical' ? 'critical-text' : 'warning-text'}>
                          {product.status}
                        </span>
                      </div>
                    </div>
                  ))
                )}

                <button className="secondary-button" onClick={() => setActivePage('Alerts')}>
                  View all alerts
                </button>
              </div>

            </section>

            {/* RECENT PRODUCTS */}
            <section className="panel products-panel">
              <div className="panel-header">
                <div>
                  <h3>Recent Products</h3>
                  <p>Monitor your latest inventory items</p>
                </div>
                <button
                  className="secondary-button"
                  onClick={() => setActivePage('Inventory')}
                >
                  View all products <ArrowUpRight size={15} />
                </button>
              </div>

              {/* INVENTORY SEARCH */}
              <div className="inventory-search">
                <Search size={18} />
                <input
                  type="text"
                  placeholder="Search by product name or SKU..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>

              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>PRODUCT NAME</th>
                      <th>SKU</th>
                      <th>CATEGORY</th>
                      <th>STOCK</th>
                      <th>PRICE</th>
                      <th>STATUS</th>
                      <th>ACTIONS</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredProducts.map(product => (
                      <tr key={product.sku}>
                        <td><strong>{product.name}</strong></td>
                        <td>{product.sku}</td>
                        <td>{product.category}</td>
                        <td>{product.stock} units</td>
                        <td>{product.price}</td>
                        <td>
                          <span className={`status ${product.status.toLowerCase().replace(' ', '-')}`}>
                            {product.status}
                          </span>
                        </td>
                        <td>
                          <div className="product-actions">
                            <button
                              className="edit-button"
                              title="Edit Product"
                              onClick={() => handleEditProduct(product)}
                            >
                              <Pencil size={16} />
                            </button>

                            <button
                              className="delete-button"
                              title="Delete Product"
                              onClick={() => handleDeleteProduct(product)}
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <footer className="footer">
              StockSense © 2026 · Intelligent Inventory Management
            </footer>
          </>
        )}

        {/* INVENTORY PAGE */}
        {activePage === 'Inventory' && (
          <section className="panel products-panel">
            <div className="panel-header">
              <div>
                <h3>Inventory Management</h3>
                <p>Manage and monitor all your products</p>
              </div>

              <button className="primary-button" onClick={() => setShowModal(true)}>
                <Plus size={18} />
                Add Product
              </button>
            </div>

            <div className="inventory-filters">
              {/* CATEGORY FILTER */}
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
              >
                <option value="All">All Categories</option>
                <option value="Electronics">Electronics</option>
                <option value="Furniture">Furniture</option>
                <option value="Accessories">Accessories</option>
                <option value="Clothing">Clothing</option>
                <option value="Other">Other</option>
              </select>

              {/* STATUS FILTER */}
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="All">All Statuses</option>
                <option value="In Stock">In Stock</option>
                <option value="Low Stock">Low Stock</option>
                <option value="Critical">Critical</option>
              </select>
            </div>

            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>PRODUCT NAME</th>
                    <th>SKU</th>
                    <th>CATEGORY</th>
                    <th>STOCK</th>
                    <th>PRICE</th>
                    <th>STATUS</th>
                    <th>ACTIONS</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredProducts.map(product => (
                    <tr key={product.sku}>
                      <td><strong>{product.name}</strong></td>
                      <td>{product.sku}</td>
                      <td>{product.category}</td>
                      <td>{product.stock} units</td>
                      <td>{product.price}</td>
                      <td>
                        <span className={`status ${product.status.toLowerCase().replace(' ', '-')}`}>
                          {product.status}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="secondary-button"
                          disabled={product.stock === 0}
                          onClick={() => { setSaleProduct(product); setSaleQty('1') }}
                        >
                          Record Sale
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* NEW PAGES */}
        {activePage === 'Records' && <Records products={products} />}
        {activePage === 'Forecasting' && salesData.length > 0 && <Forecasting products={products} salesData={salesData} />}
        {activePage === 'Analytics' && salesData.length > 0 && <Analytics products={products} salesData={salesData.slice(0, -1)} />}
        {activePage === 'Alerts' && <Alerts products={products} onRestock={handleRestock} />}
        {activePage === 'Settings' && (
          <SettingsPage settings={settings} onSave={saveSettings} products={products} onSignOut={handleLogout} />
        )}

      </main>
 
      {/* RECORD SALE MODAL */}
      {saleProduct && (
        <div className="modal-overlay" onClick={() => setSaleProduct(null)}>
          <div className="product-modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2>Record Sale</h2>
                <p>{saleProduct.name}: {saleProduct.stock} units available</p>
              </div>
            </div>
            <form onSubmit={handleRecordSale}>
              <label>Quantity sold</label>
              <input
                required
                autoFocus
                type="number"
                min="1"
                max={saleProduct.stock}
                value={saleQty}
                onChange={e => setSaleQty(e.target.value)}
              />
              <div className="modal-actions">
                <button type="button" className="secondary-button" onClick={() => setSaleProduct(null)}>Cancel</button>
                <button type="submit" className="primary-button">Confirm Sale</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD PRODUCT MODAL */}
      {showModal && (
        <div
          className={`modal-overlay ${closingPopup === 'add' ? 'closing' : ''}`}
          onClick={() => closePopup('add', () => setShowModal(false))}
        >
          <div className="product-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2>Add New Product</h2>
                <p>Enter the details of your inventory item.</p>
              </div>
              <button
                className="close-button"
                type="button"
                onClick={(e) => { e.stopPropagation(); closePopup('add', () => setShowModal(false)) }}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleAddProduct}>
              <label>Product Name</label>
              <input
                required
                placeholder="Enter product name"
                value={newProduct.name}
                onChange={e => setNewProduct({ ...newProduct, name: e.target.value })}
              />

              <label>SKU</label>
              <input
                required
                placeholder="e.g. PRD-006"
                value={newProduct.sku}
                onChange={e => setNewProduct({ ...newProduct, sku: e.target.value })}
              />

              <label>Category</label>
              <select
                value={newProduct.category}
                onChange={e => setNewProduct({ ...newProduct, category: e.target.value })}
              >
                <option>Electronics</option>
                <option>Furniture</option>
                <option>Accessories</option>
                <option>Clothing</option>
                <option>Other</option>
              </select>

              <div className="form-row">
                <div>
                  <label>Quantity</label>
                  <input
                    required
                    type="number"
                    min="0"
                    placeholder="0"
                    value={newProduct.stock}
                    onChange={e => setNewProduct({ ...newProduct, stock: e.target.value })}
                  />
                </div>
                <div>
                  <label>Unit Price (₹)</label>
                  <input
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="0"
                    value={newProduct.price}
                    onChange={e => setNewProduct({ ...newProduct, price: e.target.value })}
                  />
                </div>
              </div>

              <label>Minimum Stock Level</label>
              <input
                required
                type="number"
                min="0"
                value={newProduct.minStock}
                onChange={e => setNewProduct({ ...newProduct, minStock: e.target.value })}
              />

              <div className="modal-actions">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => closePopup('add', () => setShowModal(false))}
                >
                  Cancel
                </button>
                <button type="submit" className="primary-button">
                  <Plus size={16} /> Save Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT PRODUCT MODAL */}
      {showEditModal && editingProduct && (
        <div
          className={`modal-overlay ${closingPopup === 'edit' ? 'closing' : ''}`}
          onClick={() => closePopup('edit', handleCloseEditModal)}
        >
          <div className="product-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2>Edit Product</h2>
                <p>Update your inventory details.</p>
              </div>

              <button
                className="close-button"
                type="button"
                onClick={() => closePopup('edit', handleCloseEditModal)}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleUpdateProduct}>
              <label>Product Name</label>
              <input
                required
                value={editingProduct.name}
                onChange={e => setEditingProduct({ ...editingProduct, name: e.target.value })}
              />

              <label>SKU</label>
              <input
                required
                value={editingProduct.sku}
                onChange={e => setEditingProduct({ ...editingProduct, sku: e.target.value })}
              />

              <label>Category</label>
              <select
                value={editingProduct.category}
                onChange={e => setEditingProduct({ ...editingProduct, category: e.target.value })}
              >
                <option>Electronics</option>
                <option>Furniture</option>
                <option>Accessories</option>
                <option>Clothing</option>
                <option>Other</option>
              </select>

              <div className="form-row">
                <div>
                  <label>Quantity</label>
                  <input
                    required
                    type="number"
                    min="0"
                    value={editingProduct.stock}
                    onChange={e => setEditingProduct({ ...editingProduct, stock: e.target.value })}
                  />
                </div>

                <div>
                  <label>Unit Price (₹)</label>
                  <input
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    value={editingProduct.price}
                    onChange={e => setEditingProduct({ ...editingProduct, price: e.target.value })}
                  />
                </div>
              </div>

              <label>Minimum Stock Level</label>
              <input
                required
                type="number"
                min="0"
                value={editingProduct.minStock}
                onChange={e => setEditingProduct({ ...editingProduct, minStock: e.target.value })}
              />

              <div className="modal-actions">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => closePopup('edit', handleCloseEditModal)}
                >
                  Cancel
                </button>

                <button type="submit" className="primary-button">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DUPLICATE SKU DIALOG */}
      {showDuplicateModal && (
        <div
          className="modal-overlay"
          onClick={() => setShowDuplicateModal(false)}
        >
          <div
            className="product-modal alert-modal"
            onClick={e => e.stopPropagation()}
          >
            <div className="alert-icon warning">
              <AlertTriangle size={30} />
            </div>

            <h2>SKU Already Exists</h2>
            <p>
              A product with this SKU already exists.
              Please enter a different SKU.
            </p>

            <div className="modal-actions">
              <button
                className="primary-button"
                onClick={() => setShowDuplicateModal(false)}
              >
                Okay
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION DIALOG */}
      {showDeleteModal && productToDelete && (
        <div
          className={`modal-overlay ${closingPopup === 'delete' ? 'closing' : ''}`}
          onClick={() => closePopup('delete', handleCloseDeleteModal)}
        >
          <div
            className="product-modal alert-modal"
            onClick={e => e.stopPropagation()}
          >
            <div className="alert-icon danger">
              <Trash2 size={28} />
            </div>

            <h2>Delete Product?</h2>
            <p>
              Are you sure you want to delete
              <strong> {productToDelete.name}</strong>?
              This action cannot be undone.
            </p>

            <div className="modal-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={() => closePopup('delete', handleCloseDeleteModal)}
              >
                Cancel
              </button>

              <button
                type="button"
                className="delete-confirm-button"
                onClick={() => closePopup('delete', handleConfirmDelete)}
              >
                Delete Product
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}

export default App