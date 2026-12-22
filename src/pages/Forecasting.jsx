import { TrendingUp, PackageCheck, AlertTriangle, ShoppingCart } from 'lucide-react'
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts'

// Estimated daily demand per product (stable per SKU until real sales data exists)
const dailyDemand = (sku) => 2 + ([...sku].reduce((a, c) => a + c.charCodeAt(0), 0) % 9)

// Simple linear-trend forecast over monthly sales
function buildForecast(data) {
  const n = data.length
  const xs = data.map((_, i) => i)
  const ys = data.map(d => d.sales)
  const mx = xs.reduce((a, b) => a + b, 0) / n
  const my = ys.reduce((a, b) => a + b, 0) / n
  const slope = xs.reduce((s, x, i) => s + (x - mx) * (ys[i] - my), 0) / xs.reduce((s, x) => s + (x - mx) ** 2, 0)
  const intercept = my - slope * mx
  return ['Aug', 'Sep', 'Oct'].map((month, i) => ({
    month, forecast: Math.round(intercept + slope * (n + i)),
  }))
}

export default function Forecasting({ products, salesData }) {
  const future = buildForecast(salesData)
  const last = salesData[salesData.length - 1]
  const chartData = [
    ...salesData.map(d => ({ month: d.month, actual: d.sales })),
  ]
  chartData[chartData.length - 1].forecast = last.sales // joins the two lines
  future.forEach(f => chartData.push(f))

  const growth = (((future[0].forecast - last.sales) / last.sales) * 100).toFixed(1)

  const rows = products.map(p => {
    const demand = dailyDemand(p.sku)
    const daysLeft = Math.floor(p.stock / demand)
    const reorder = Math.max(0, demand * 30 - p.stock)
    const risk = daysLeft <= 7 ? 'Critical' : daysLeft <= 21 ? 'Low Stock' : 'In Stock'
    return { ...p, demand, daysLeft, reorder, risk }
  })

  const needReorder = rows.filter(r => r.reorder > 0)
  const totalReorder = needReorder.reduce((s, r) => s + r.reorder, 0)

  return (
    <>
      <section className="stats-grid">
        <div className="stat-card">
          <div className="stat-top"><span>Forecast: {future[0].month}</span>
            <div className="stat-icon purple"><TrendingUp size={20} /></div></div>
          <h2>{future[0].forecast.toLocaleString('en-IN')}</h2>
          <div className={`stat-change ${growth >= 0 ? 'positive' : 'negative'}`}>{growth >= 0 ? '+' : ''}{growth}% <span>vs {last.month}</span></div>
        </div>
        <div className="stat-card">
          <div className="stat-top"><span>3-month outlook</span>
            <div className="stat-icon blue"><ShoppingCart size={20} /></div></div>
          <h2>{future.reduce((s, f) => s + f.forecast, 0).toLocaleString('en-IN')}</h2>
          <div className="stat-change positive">Units expected <span>Aug to Oct</span></div>
        </div>
        <div className="stat-card">
          <div className="stat-top"><span>Products to reorder</span>
            <div className="stat-icon orange"><AlertTriangle size={20} /></div></div>
          <h2>{needReorder.length}</h2>
          <div className="stat-change negative">Below 30-day demand</div>
        </div>
        <div className="stat-card">
          <div className="stat-top"><span>Units to order</span>
            <div className="stat-icon green"><PackageCheck size={20} /></div></div>
          <h2>{totalReorder.toLocaleString('en-IN')}</h2>
          <div className="stat-change positive">To cover 30 days</div>
        </div>
      </section>

      <section className="panel page-panel">
        <div className="panel-header">
          <div><h3>Sales forecast</h3><p>Actual sales and a trend-based projection for the next 3 months</p></div>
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
          <div><h3>Reorder planner</h3><p>Based on estimated daily demand per product</p></div>
        </div>
        <div className="table-wrapper">
          <table>
            <thead><tr>
              <th>PRODUCT</th><th>IN STOCK</th><th>DAILY DEMAND</th><th>DAYS LEFT</th><th>SUGGESTED ORDER</th><th>RISK</th>
            </tr></thead>
            <tbody>
              {rows.map(r => (
                <tr key={r.sku}>
                  <td><strong>{r.name}</strong></td>
                  <td>{r.stock} units</td>
                  <td>{r.demand}/day</td>
                  <td>{r.daysLeft} days</td>
                  <td>{r.reorder > 0 ? `${r.reorder} units` : 'None needed'}</td>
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
