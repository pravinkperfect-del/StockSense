import { Download, IndianRupee, CalendarDays, Layers } from 'lucide-react'
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts'

const toNumber = (price) => Number(String(price).replace(/[₹,]/g, ''))

export default function Analytics({ products, salesData }) {
  const totalSales = salesData.reduce((s, d) => s + d.sales, 0)
  const best = salesData.reduce((a, b) => (b.sales > a.sales ? b : a))

  const byCategory = Object.values(
    products.reduce((acc, p) => {
      acc[p.category] ??= { category: p.category, value: 0, items: 0 }
      acc[p.category].value += toNumber(p.price) * p.stock
      acc[p.category].items += 1
      return acc
    }, {})
  )

  const statuses = ['In Stock', 'Low Stock', 'Critical'].map(s => ({
    name: s, count: products.filter(p => p.status === s).length,
  }))

  const exportCSV = () => {
    const header = ['Name', 'SKU', 'Category', 'Stock', 'Price', 'Status']
    const lines = products.map(p =>
      [p.name, p.sku, p.category, p.stock, toNumber(p.price), p.status]
        .map(v => `"${String(v).replace(/"/g, '""')}"`).join(','))
    const blob = new Blob([[header.join(','), ...lines].join('\n')], { type: 'text/csv' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'stocksense-inventory-report.csv'
    a.click()
    URL.revokeObjectURL(a.href)
  }

  return (
    <>
      <section className="welcome-section">
        <div>
          <h2>Reports</h2>
          <p>Understand where your stock value sits and how sales are trending.</p>
        </div>
        <button className="primary-button" onClick={exportCSV}>
          <Download size={18} /> Download report (CSV)
        </button>
      </section>

      <section className="stats-grid">
        <div className="stat-card">
          <div className="stat-top"><span>Sales (7 months)</span><div className="stat-icon green"><IndianRupee size={20} /></div></div>
          <h2>{totalSales.toLocaleString('en-IN')}</h2>
          <div className="stat-change positive">Units sold</div>
        </div>
        <div className="stat-card">
          <div className="stat-top"><span>Best month</span><div className="stat-icon purple"><CalendarDays size={20} /></div></div>
          <h2>{best.month}</h2>
          <div className="stat-change positive">{best.sales.toLocaleString('en-IN')} units</div>
        </div>
        <div className="stat-card">
          <div className="stat-top"><span>Categories</span><div className="stat-icon blue"><Layers size={20} /></div></div>
          <h2>{byCategory.length}</h2>
          <div className="stat-change positive">With active stock</div>
        </div>
        <div className="stat-card">
          <div className="stat-top"><span>Avg. monthly sales</span><div className="stat-icon orange"><IndianRupee size={20} /></div></div>
          <h2>{Math.round(totalSales / salesData.length).toLocaleString('en-IN')}</h2>
          <div className="stat-change positive">Units per month</div>
        </div>
      </section>

      <section className="middle-grid">
        <div className="panel">
          <div className="panel-header">
            <div><h3>Stock value by category</h3><p>Price × quantity in stock (₹)</p></div>
          </div>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byCategory}>
                <CartesianGrid stroke="#292B36" strokeDasharray="4 4" vertical={false} />
                <XAxis dataKey="category" stroke="#858797" tickLine={false} axisLine={false} />
                <YAxis stroke="#858797" tickLine={false} axisLine={false} />
                <Tooltip cursor={{ fill: '#22232d' }} formatter={(v) => `₹${v.toLocaleString('en-IN')}`}
                  contentStyle={{ background: '#1C1E27', border: '1px solid #343746', borderRadius: '10px' }} />
                <Bar dataKey="value" fill="#8B5CF6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="panel">
          <div className="panel-header">
            <div><h3>Stock health</h3><p>Products by status</p></div>
          </div>
          <div className="health-list">
            {statuses.map(s => (
              <div key={s.name} className="health-row">
                <div className="health-label">
                  <span className={`status ${s.name.toLowerCase().replace(' ', '-')}`}>{s.name}</span>
                  <strong>{s.count}</strong>
                </div>
                <div className="health-track">
                  <div className={`health-fill ${s.name.toLowerCase().replace(' ', '-')}`}
                    style={{ width: `${products.length ? (s.count / products.length) * 100 : 0}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}