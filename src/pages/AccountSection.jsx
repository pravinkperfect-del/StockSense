import { useEffect, useState } from 'react';
import { getAccount, updateAccount } from '../auth';

const empty = { current_password: '', new_password: '', confirm: '' };
const fields = [
  ['email', 'Email', 'email', 'email'],
  ['current_password', 'Current password', 'password', 'current-password'],
  ['new_password', 'New password (optional)', 'password', 'new-password'],
  ['confirm', 'Repeat new password', 'password', 'new-password'],
];

export default function AccountSection() {
  const [form, setForm] = useState({ email: '', ...empty });
  const [message, setMessage] = useState('');

  useEffect(() => {
    getAccount()
      .then(({ email }) => setForm((f) => ({ ...f, email })))
      .catch((e) => setMessage(e.message));
  }, []);

  async function save(event) {
    event.preventDefault();
    if (form.new_password !== form.confirm) return setMessage('The new passwords do not match.');
    try {
      const { email } = await updateAccount(form);
      setForm({ email, ...empty });
      setMessage('Account updated.');
    } catch (e) {
      setMessage(e.message);
    }
  }

  return (
    <section className="panel">
      <div className="panel-header"><h3>Email and password</h3></div>
      <form onSubmit={save} style={{ display: 'grid', gap: 12, padding: 16 }}>
        {fields.map(([key, label, type, autoComplete]) => (
          <label key={key} style={{ display: 'grid', gap: 4 }}>
            {label}
            <input
              type={type}
              autoComplete={autoComplete}
              value={form[key]}
              required={key === 'email' || key === 'current_password'}
              onChange={(e) => setForm({ ...form, [key]: e.target.value })}
              style={{ padding: 10, borderRadius: 8, border: '1px solid #ccc', font: 'inherit' }}
            />
          </label>
        ))}
        <button type="submit" className="primary-button">Update account</button>
        <p role="status">{message}</p>
      </form>
    </section>
  );
}