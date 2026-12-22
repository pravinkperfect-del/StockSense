import { useState } from 'react'
import { AlertTriangle, CheckCircle2, PackagePlus, Check } from 'lucide-react'

export default function Alerts({ products, onRestock }) {
  const [filter, setFilter] = useState('All')
  const [resolved, setResolved] = useState([])

  const active = products.filter(p => p.status !== 'In Stock' && !resolved.includes(p.sku))
  const shown = active.filter(p => filter === 'All' || p.status === filter)
  const count = (s) => active.filter(p => p.status === s).length

  return (
    <section className="panel page-panel">
      <div className="panel-header">
        <div>
          <h3>Stock alerts</h3>
          <p>{active.length} product{active.length === 1 ? '' : 's'} need attention</p>
        </div>
      </div>

      <div className="tab-row">
        {[['All', active.length], ['Critical', count('Critical')], ['Low Stock', count('Low Stock')]].map(([name, n]) => (
          <button key={name} type="button" className={`tab ${filter === name ? 'active' : ''}`} onClick={() => setFilter(name)}>
            {name} <span>{n}</span>
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <div className="empty-state">
          <CheckCircle2 size={34} />
          <h3>All clear</h3>
          <p>No products match this filter. Restocked and resolved items disappear from this list.</p>
        </div>
      ) : (
        shown.map(p => (
          <div className="alert-row" key={p.sku}>
            <div className={`alert-icon ${p.status === 'Critical' ? 'red' : 'orange'}`}><AlertTriangle size={18} /></div>
            <div className="alert-info">
              <strong>{p.name}</strong>
              <p>{p.sku} · {p.category} · {p.stock === 0 ? 'Out of stock' : `Only ${p.stock} units left`}</p>
            </div>
            <span className={`status ${p.status.toLowerCase().replace(' ', '-')}`}>{p.status}</span>
            <div className="alert-actions">
              <button type="button" className="primary-button small" onClick={() => onRestock(p.sku, 50)}>
                <PackagePlus size={15} /> Restock +50
              </button>
              <button type="button" className="secondary-button" onClick={() => setResolved(r => [...r, p.sku])}>
                <Check size={14} /> Resolve
              </button>
            </div>
          </div>
        ))
      )}
    </section>
  )
}