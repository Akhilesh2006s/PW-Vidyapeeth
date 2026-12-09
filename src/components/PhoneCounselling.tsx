import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { messageOf } from '../format';
import type { Session, SpokenLanguage } from '../types';
import { Field } from './ui';

export function PhoneCounselling({language}:{language:SpokenLanguage}) {
  const navigate = useNavigate();
  const [config,setConfig] = useState<{configured:boolean;agentReady:boolean}|null>(null);
  const [spokenLanguage,setSpokenLanguage] = useState<SpokenLanguage>(language);
  const [contactRole,setContactRole] = useState<'parent'|'student'>('parent');
  const [phone,setPhone] = useState('');
  const [consent,setConsent] = useState(false);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const request = useRef<string|null>(null);
  useEffect(()=>{
    api<{data:{configured:boolean;agentReady:boolean}}>('/sessions/phone-call/config')
      .then(r=>setConfig(r.data)).catch(e=>setError(messageOf(e)));
  },[]);
  const validPhone = /^(?:\+?91)?[6-9]\d{9}$/.test(phone.replace(/[\s()-]/g,''));
  return <section className="card stack">
    <h2>Phone Counselling</h2>
    <p>Enter the parent or student's mobile number. Answer the call on your registered mobile; the other participant is connected automatically. No manual student or parent registration is required.</p>
    {config && !config.configured && <div className="banner">Phone calling is not configured. Ask your administrator to enable the telephony provider.</div>}
    {config?.configured && !config.agentReady && <div className="banner">Your counsellor account must have a valid mobile number. Ask your administrator to update it.</div>}
    {error && <div role="alert" className="banner danger">{error}</div>}
    <form className="stack" onSubmit={async e=>{
      e.preventDefault();
      if (!config?.configured || !config.agentReady || !validPhone || !consent || busy) return;
      setBusy(true);setError('');
      try {
        request.current ||= crypto.randomUUID();
        const response = await api<{data:Session}>('/sessions/phone-call',{method:'POST',body:JSON.stringify({
          phone,contactRole,language:spokenLanguage,recordingConsent:consent,requestId:request.current,
        })});
        navigate('/sessions/'+response.data.id);
      } catch(e) {setError(messageOf(e));}
      finally {setBusy(false);}
    }}>
      <Field label="Spoken language">
        <select value={spokenLanguage} disabled={busy} onChange={e=>{setSpokenLanguage(e.target.value as SpokenLanguage);request.current=null;}}>
          <option value="mixed">Telugu + English</option><option value="te">Telugu</option><option value="en">English</option>
        </select>
      </Field>
      <Field label="Calling">
        <select disabled={busy} value={contactRole} onChange={e=>{setContactRole(e.target.value as 'parent'|'student');setConsent(false);request.current=null;}}><option value="parent">Parent / guardian</option><option value="student">Student</option></select>
      </Field>
      <Field label={contactRole==='parent'?'Parent / guardian mobile number':'Student mobile number'}>
        <input type="tel" autoComplete="tel" placeholder="+91 98765 43210" required value={phone} disabled={busy} onChange={e=>{setPhone(e.target.value);setConsent(false);request.current=null;}}/>
      </Field>
      <label style={{display:'flex',alignItems:'center',gap:10}}>
        <input style={{width:16,height:16,flexShrink:0,margin:0}} type="checkbox" checked={consent} disabled={busy} onChange={e=>setConsent(e.target.checked)}/>
        I verified the contact number and all participants (including the guardian when applicable) have agreed to call recording and AI processing before the call.
      </label>
      <div><button type="submit" disabled={!config?.configured || !config.agentReady || !consent || !validPhone || busy}>{busy?'Connecting…':'Call & Auto Analyse'}</button></div>
    </form>
  </section>;
}
