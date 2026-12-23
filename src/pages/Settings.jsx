import { useState, useEffect } from 'react'
import { Download, LogOut } from 'lucide-react'
import { api } from '../api'
import { DEFAULTS } from '../useSettings'
import AccountSection from './AccountSection'

const toNumber = (price) => Number(String(price).replace(/[₹,]/g, ''))

function download(name, text, type) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([text], { type }))
  a.download = name
  a.click()
  URL.revokeObjectURL(a.href)
}

function Toggle({ checked, onChange, label, hint }) {
  return (
    <div className="set-row">
      <div>
        <strong>{label}</strong>
        <p>{hint}</p>
      </div>
      <button type="button" role="switch" aria-checked={checked} aria-label={label}
        className={`switch ${checked ? 'on' : ''}`} onClick={() => onChange(!checked)}>
        <i />
      </button>
    </div>
  )
}

export default function Settings({ settings, onSave, products, onSignOut }) {
  const [draft, setDraft] = useState(settings)
  const [errors, setErrors] = useState({})
  const [saved, setSaved] = useState('')   // '', 'server' or 'local'
  const [online, setOnline] = useState(null) // null = checking, true/false = backend reachable

  // Ask the backend once, so the page can show whether settings really are stored there.
  useEffect(() => {
    api.get('/settings').then(() => setOnline(true)).catch(() => setOnline(false))
  }, [])

  const dirty = JSON.stringify(draft) !== JSON.stringify(settings)
  const set = (key, value) => {
    setDraft(d => ({ ...d, [key]: value }))
    setErrors(e => ({ ...e, [key]: '' }))
    setSaved('')
  }

  const save = async (e) => {
    e.preventDefault()
    const min = Number(draft.defaultMinStock)
    const next = {}
    if (!draft.name.trim()) next.name = 'Enter your name.'
    if (!draft.role.trim()) next.role = 'Enter your role.'
    if (!Number.isInteger(min) || min < 0) next.defaultMinStock = 'Use a whole number, 0 or more.'
    setErrors(next)
    if (Object.keys(next).length) return
    const clean = { ...draft, name: draft.name.trim(), role: draft.role.trim(), companyName: draft.companyName.trim(), defaultMinStock: min }
    setDraft(clean)
    const ok = await onSave(clean)
    setSaved(ok ? 'server' : 'local')
  }

  let status = ['', 'Checking the server...']
  if (saved === 'server' && !dirty) status = ['ok', 'Settings saved to the server']
  else if (saved === 'local' && !dirty) status = ['warn', 'Saved on this device only. The server could not be reached.']
  else if (online === true) status = ['ok', 'Connected. Settings are stored on the server.']
  else if (online === false) status = ['warn', 'Server not reachable. Changes will be saved on this device only.']

  const exportCSV = () => {
    const rows = products.map(p =>
      [p.name, p.sku, p.category, p.stock, toNumber(p.price), p.status]
        .map(v => `"${String(v).replace(/"/g, '""')}"`).join(','))
    download('stocksense-products.csv',
      [['Name', 'SKU', 'Category', 'Stock', 'Price', 'Status'].join(','), ...rows].join('\n'), 'text/csv')
  }
  const exportJSON = () =>
    download('stocksense-products.json',
      JSON.stringify(products.map(p => ({ ...p, price: toNumber(p.price) })), null, 2), 'application/json')

  return (
    <>
      <form onSubmit={save} noValidate>
        <div className="set-grid">

          <section className="panel">
            <div className="panel-header"><div><h3>Profile</h3><p>Shown in the sidebar and greeting</p></div></div>
            <div className="set-field">
              <label htmlFor="s-name">Display name</label>
              <input id="s-name" value={draft.name} onChange={e => set('name', e.target.value)} aria-invalid={!!errors.name} />
              {errors.name && <span className="set-err">{errors.name}</span>}
            </div>
            <div className="set-field">
              <label htmlFor="s-role">Role</label>
              <input id="s-role" value={draft.role} onChange={e => set('role', e.target.value)} aria-invalid={!!errors.role} />
              {errors.role && <span className="set-err">{errors.role}</span>}
            </div>
            <div className="set-field">
              <label htmlFor="s-company">Company name (optional)</label>
              <input id="s-company" maxLength={60} value={draft.companyName} onChange={e => set('companyName', e.target.value)} />
              <span className="set-hint">Shown under StockSense in the sidebar.</span>
            </div>
          </section>

          <section className="panel">
            <div className="panel-header"><div><h3>Inventory defaults</h3><p>Used when you add a new product</p></div></div>
            <div className="set-field">
              <label htmlFor="s-min">Default minimum stock level</label>
              <input id="s-min" type="number" min="0" value={draft.defaultMinStock}
                onChange={e => set('defaultMinStock', e.target.value)} aria-invalid={!!errors.defaultMinStock} />
              {errors.defaultMinStock
                ? <span className="set-err">{errors.defaultMinStock}</span>
                : <span className="set-hint">Pre-fills the Minimum Stock Level field in Add Product.</span>}
            </div>
          </section>

          <section className="panel">
            <div className="panel-header"><div><h3>Notifications</h3><p>What the app highlights for you</p></div></div>
            <Toggle checked={draft.showBadge} onChange={v => set('showBadge', v)}
              label="Alert count in sidebar" hint="Show how many products need attention next to Alerts." />
            <Toggle checked={draft.showDot} onChange={v => set('showDot', v)}
              label="Bell indicator" hint="Show the dot on the bell icon in the top bar." />
          </section>

          <section className="panel">
            <div className="panel-header"><div><h3>Data and account</h3><p>Take your data with you</p></div></div>
            <div className="set-row">
              <div><strong>Export products</strong><p>{products.length} product{products.length === 1 ? '' : 's'} in your inventory.</p></div>
              <div className="set-actions">
                <button type="button" className="secondary-button" onClick={exportCSV}><Download size={14} /> CSV</button>
                <button type="button" className="secondary-button" onClick={exportJSON}><Download size={14} /> JSON</button>
              </div>
            </div>
            <div className="set-row">
              <div><strong>Sign out</strong><p>End this session on this device.</p></div>
              <button type="button" className="delete-confirm-button set-signout" onClick={onSignOut}><LogOut size={14} /> Sign out</button>
            </div>
          </section>

        </div>

        <div className="set-savebar">
          <span className={`set-status ${status[0]}`}>{status[1]}</span>
          <button type="button" className="secondary-button" disabled={!dirty}
            onClick={() => { setDraft(settings); setErrors({}) }}>Discard changes</button>
          <button type="button" className="secondary-button"
            onClick={() => { setDraft({ ...DEFAULTS }); setSaved('') }}>Restore defaults</button>
          <button type="submit" className="primary-button" disabled={!dirty}>Save changes</button>
        </div>
      </form>

      <AccountSection />
    </>
  )
}