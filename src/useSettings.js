import { useState, useEffect } from 'react'
import { api } from './api'

const KEY = 'ss_settings'

export const DEFAULTS = {
  name: 'Admin User',
  role: 'Store Manager',
  companyName: '',
  defaultMinStock: 10,
  showBadge: true,
  showDot: true,
}

const cache = (s) => { try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* storage unavailable */ } }

function read() {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') } }
  catch { return { ...DEFAULTS } }
}

export function useSettings() {
  const [settings, setSettings] = useState(read)

  useEffect(() => {
    api.get('/settings')
      .then(res => { const merged = { ...DEFAULTS, ...res.data }; setSettings(merged); cache(merged) })
      .catch(() => {})
  }, [])

  const saveSettings = async (next) => {
    const merged = { ...settings, ...next }
    setSettings(merged)
    cache(merged)
    try { await api.put('/settings', merged); return true } catch { return false }
  }

  return { settings, saveSettings }
}