
import { useState, useEffect } from 'react'
import { api } from '../api'

export default function Records({ products }) {
  const [sales, setSales] = useState([])
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('all')

  useEffect(() => {
    api.get('/sales')
      .then(res => {
        setSales(res.data)
        setError('')
      })
      .catch(() => setError('Could not load transaction records. Is the backend running?'))
  }, [products])

  const filteredSales = sales.filter(record =>
    filter === 'all' || record.type === filter
  )

  return (
    <section className="panel page-panel">
      <div className="panel-header">
        <div>
          <h3>Inventory records</h3>
          <p>Every recorded sale and restock, newest first</p>
        </div>

        <select
          value={filter}
          onChange={e => setFilter(e.target.value)}
        >
          <option value="all">All transactions</option>
          <option value="sale">Sales</option>
          <option value="restock">Restocks</option>
        </select>
      </div>

      {error ? <p>{error}</p> : (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>DATE</th>
                <th>PRODUCT</th>
                <th>SKU</th>
                <th>TYPE</th>
                <th>QUANTITY</th>
              </tr>
            </thead>

            <tbody>
              {filteredSales.map(s => (
                <tr key={s.id}>
                  <td>
                    {new Date(s.created_at).toLocaleString('en-IN', {
                      dateStyle: 'medium',
                      timeStyle: 'short'
                    })}
                  </td>
                  <td><strong>{s.name}</strong></td>
                  <td>{s.sku}</td>
                  <td>
                    <span className={`status-badge ${s.type === 'sale' ? 'low' : 'in-stock'}`}>
                      {s.type === 'sale' ? 'Sale' : 'Restock'}
                    </span>
                  </td>
                  <td>
                    {s.type === 'sale' ? '−' : '+'}{s.quantity} units
                  </td>
                </tr>
              ))}

              {filteredSales.length === 0 && (
                <tr>
                  <td colSpan="5">No transaction records found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
