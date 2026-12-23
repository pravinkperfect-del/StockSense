import { useState, useEffect } from 'react'
import { api } from '../api'

export default function Records({ products }) {
  const [sales, setSales] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/sales')
      .then(res => { setSales(res.data); setError('') })
      .catch(() => setError('Could not load sales records. Is the backend running?'))
  }, [products])

  return (
    <section className="panel page-panel">
      <div className="panel-header">
        <div><h3>Sales records</h3><p>Every recorded sale, newest first</p></div>
      </div>
      {error ? <p>{error}</p> : (
        <div className="table-wrapper">
          <table>
            <thead><tr><th>DATE</th><th>PRODUCT</th><th>SKU</th><th>QUANTITY</th></tr></thead>
            <tbody>
              {sales.map(s => (
                <tr key={s.id}>
                  <td>{new Date(s.created_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</td>
                  <td><strong>{s.name}</strong></td>
                  <td>{s.sku}</td>
                  <td>{s.quantity} units</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
