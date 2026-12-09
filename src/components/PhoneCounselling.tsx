import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { messageOf } from '../format';
import type { Session, SpokenLanguage } from '../types';
import { Field } from './ui';

export function PhoneCounselling({ language }: { language: SpokenLanguage }) {
  const navigate = useNavigate();
  const [spokenLanguage, setSpokenLanguage] = useState<SpokenLanguage>(language);
  const [contactRole, setContactRole] = useState<'parent' | 'student'>('parent');
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef(false);
  const validPhone = /^(?:\+?91)?[6-9]\d{9}$/.test(phone.replace(/[\s()-]/g, ''));
  return <section className="card stack">
    <h2>Phone Counselling</h2>
    <p>Call a parent or student using your normal mobile SIM. No separate calling provider is required. After the call, upload the recording for AI analysis and registration.</p>
    {error && <div role="alert" className="banner danger">{error}</div>}
    <form className="stack" onSubmit={async e => {
      e.preventDefault();
      if (!validPhone || pending.current) return;
      pending.current = true;
      setBusy(true); setError('');
      try {
        const response = await api<{ data: Session }>('/sessions', {
          method: 'POST',
          body: JSON.stringify({
            voiceRegistration: true, language: spokenLanguage,
            title: 'Phone counselling', directCall: { phone, contactRole },
          }),
        });
        navigate('/sessions/' + response.data.id);
      } catch (err) { setError(messageOf(err)); }
      finally { pending.current = false; setBusy(false); }
    }}>
      <Field label="Spoken language">
        <select value={spokenLanguage} disabled={busy} onChange={e => setSpokenLanguage(e.target.value as SpokenLanguage)}>
          <option value="mixed">Telugu + English</option><option value="te">Telugu</option><option value="en">English</option>
        </select>
      </Field>
      <Field label="Calling">
        <select disabled={busy} value={contactRole} onChange={e => setContactRole(e.target.value as 'parent' | 'student')}>
          <option value="parent">Parent / guardian</option><option value="student">Student</option>
        </select>
      </Field>
      <Field label={contactRole === 'parent' ? 'Parent / guardian mobile number' : 'Student mobile number'}>
        <input type="tel" autoComplete="tel" placeholder="+91 98765 43210" required value={phone} disabled={busy} onChange={e => setPhone(e.target.value)} />
      </Field>
      <p className="muted">Obtain permission from everyone (and the guardian when applicable) before recording. Your phone must support recording and exporting the file. The browser cannot automatically record SIM calls.</p>
      <div><button type="submit" disabled={!validPhone || busy}>{busy ? 'Preparing…' : 'Prepare phone call'}</button></div>
    </form>
  </section>;
}
