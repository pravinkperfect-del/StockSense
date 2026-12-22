import { useState, useEffect } from 'react'
import { api } from '../api'
import { TrendingUp, PackageCheck, AlertTriangle, ShoppingCart } from 'lucide-react'
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts'

const label = (ym, add = 0) => {
  const [y, m] = ym.split('-').map(Number)
  return new Date(y, m - 1 + add).toLocaleString('en', { month: 'short' })
}

export default function Forecasting({ products }) {
  const [data, setData] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all(products.map(p => api.get(`/forecast/${p.id}`)))
      .then(res => { setData(res.map(r => r.data)); setError('') })
      .catch(() => setError('Could not load the forecast. Is the backend running?'))
  }, [products])

  if (error) return <p>{error}</p>
  if (!data.length) return <p>No forecast data yet.</p>

  const history = data[0].history.map((h, i) => ({
    month: label(h.month), actual: data.reduce((s, d) => s + d.history[i].sold, 0),
  }))
  const lastKey = data[0].history.at(-1).month
  const last = history.at(-1)
  const next = { month: label(lastKey, 1), forecast: data.reduce((s, d) => s + d.predicted_demand, 0) }
  const chartData = [...history.slice(0, -1), { ...last, forecast: last.actual }, next]
  const growth = last.actual ? (((next.forecast - last.actual) / last.actual) * 100).toFixed(1) : 0

  const rows = data.map(d => ({
    ...d,
    risk: d.order_now ? 'Critical' : d.reorder_quantity > 0 ? 'Low Stock' : 'In Stock',
  }))
  const needReorder = rows.filter(r => r.reorder_quantity > 0)
  const totalReorder = needReorder.reduce((s, r) => s + r.reorder_quantity, 0)

  return (
    <>
      <section className="stats-grid">
        <div className="stat-card">
          <div className="stat-top"><span>Forecast: {next.month}</span>
            <div className="stat-icon purple"><TrendingUp size={20} /></div></div>
          <h2>{next.forecast.toLocaleString('en-IN')}</h2>
          <div className={`stat-change ${growth >= 0 ? 'positive' : 'negative'}`}>{growth >= 0 ? '+' : ''}{growth}% <span>vs {last.month}</span></div>
        </div>
        <div className="stat-card">
          <div className="stat-top"><span>Sold in {last.month}</span>
            <div className="stat-icon blue"><ShoppingCart size={20} /></div></div>
          <h2>{last.actual.toLocaleString('en-IN')}</h2>
          <div className="stat-change positive">Units <span>actual sales</span></div>
        </div>
        <div className="stat-card">
          <div className="stat-top"><span>Products to reorder</span>
            <div className="stat-icon orange"><AlertTriangle size={20} /></div></div>
          <h2>{needReorder.length}</h2>
          <div className="stat-change negative">Below forecast need</div>
        </div>
        <div className="stat-card">
          <div className="stat-top"><span>Units to order</span>
            <div className="stat-icon green"><PackageCheck size={20} /></div></div>
          <h2>{totalReorder.toLocaleString('en-IN')}</h2>
          <div className="stat-change positive">Lead time + 30 days + buffer</div>
        </div>
      </section>

      <section className="panel page-panel">
        <div className="panel-header">
          <div><h3>Sales forecast</h3><p>Actual sales and a trend-based projection for next month</p></div>
        </div>
        <div className="chart-legend">
          <span><i className="legend-dot sales-dot"></i> Actual</span>
          <span><i className="legend-dot stock-dot"></i> Forecast</span>
        </div>
        <div className="chart-container">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <CartesianGrid stroke="#292B36" strokeDasharray="4 4" vertical={false} />
              <XAxis dataKey="month" stroke="#858797" tickLine={false} axisLine={false} />
              <YAxis stroke="#858797" tickLine={false} axisLine={false} />
              <Tooltip contentStyle={{ background: '#1C1E27', border: '1px solid #343746', borderRadius: '10px' }} />
              <Line type="monotone" dataKey="actual" stroke="#A78BFA" strokeWidth={2.5} dot={false} />
              <Line type="monotone" dataKey="forecast" stroke="#38BDF8" strokeWidth={2.5} strokeDasharray="6 5" dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="panel page-panel">
        <div className="panel-header">
          <div><h3>Reorder planner</h3><p>Based on each product’s sales history</p></div>
        </div>
        <div className="table-wrapper">
          <table>
            <thead><tr>
              <th>PRODUCT</th><th>IN STOCK</th><th>NEXT MONTH</th><th>DAYS LEFT</th><th>SUGGESTED ORDER</th><th>RISK</th>
            </tr></thead>
            <tbody>
              {rows.map(r => (
                <tr key={r.product_id}>
                  <td><strong>{r.name}</strong></td>
                  <td>{r.stock} units</td>
                  <td>{r.predicted_demand} units</td>
                  <td>{r.days_of_stock_left === null ? 'No sales yet' : `${r.days_of_stock_left} days`}</td>
                  <td>{r.reorder_quantity > 0 ? `${r.reorder_quantity} units` : 'None needed'}</td>
                  <td><span className={`status ${r.risk.toLowerCase().replace(' ', '-')}`}>{r.risk}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  )
}
