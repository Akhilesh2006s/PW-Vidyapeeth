import { useState } from 'react';
import { api } from '../api';
import { messageOf } from '../format';
import type { RegistrationField, Session } from '../types';
import { useAuth } from '../auth';

const fields: Array<[RegistrationField,string]> = [
  ['studentName','Student name'], ['parentName','Parent name'], ['grade','Class'],
  ['relation','Relationship'], ['targetProgram','Course interest'],
  ['preferredLanguage','Preferred language'], ['phone','Parent mobile number'],
];

export function VoiceRegistrationReview({session,onConfirmed}:{session:Session;onConfirmed:()=>Promise<void>}) {
  const {user}=useAuth();
  const [form,setForm]=useState(()=>Object.fromEntries(fields.map(([key])=>[key,session.registrationExtract?.[key]?.value || (key==='phone' && session.phoneCallState==='imported' && session.phoneCallContact==='parent' ? session.phoneCallNumber : '') || ''])) as Record<RegistrationField,string>);
  const [verified,setVerified]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  if(session.registrationStatus==='confirmed') return <section className="card"><h2>Registration completed</h2><p>{session.studentName} and {session.parentName} are linked to this session.</p><p>Current application stage: <strong>{session.admission && typeof session.admission === 'object' ? session.admission.stage : 'No linked application'}</strong></p><p className="muted">Application stages are changed manually in Admissions.</p></section>;
  return <section className="card stack">
    <h2>AI Extracted Information</h2>
    <p>{session.registrationStatus==='unavailable'?'Extraction was unavailable. Enter verified details to register.':'Automatic registration could not safely finish. Review missing or conflicting details against the conversation.'}</p>
    {error && <div role="alert" className="banner danger">{error}</div>}
    <form className="form-grid" onSubmit={async e=>{
      e.preventDefault(); if(!verified||busy) return;setBusy(true);setError('');
      try {await api(`/sessions/${session.id}/registration/confirm`, {method:'POST',body:JSON.stringify({...form,preferredLanguage:form.preferredLanguage||'mixed'})}); await onConfirmed();}
      catch(err){setError(messageOf(err));} finally{setBusy(false);}
    }}>
      {fields.map(([key,label])=><label key={key}>{label}
        {key==='relation'||key==='preferredLanguage'?<select value={form[key]} onChange={e=>{setForm({...form,[key]:e.target.value});setVerified(false);}} required={key==='relation'}>
          <option value="">Not provided</option>
          {(key==='relation'?['father','mother','guardian','other']:['en','te','mixed']).map(v=><option key={v} value={v}>{v}</option>)}
        </select>:<input value={form[key]} required={key!=='targetProgram'} onChange={e=>{setForm({...form,[key]:e.target.value});setVerified(false);}} />}
        <small className="muted">{session.registrationExtract?.[key]?.evidence || (key==='phone' && session.phoneCallState==='imported' && session.phoneCallContact==='parent' ? 'Called number — verify identity' : 'Not extracted')}</small>
      </label>)}
      {user?.role==='counsellor' && <div className="form-actions"><label style={{display:'flex',alignItems:'center',gap:10}}><input style={{width:16,height:16,margin:0}} type="checkbox" checked={verified} onChange={e=>setVerified(e.target.checked)}/> I verified the identity and details with the family.</label><button disabled={!verified||busy} type="submit">Confirm & Register</button></div>}
    </form>
  </section>;
}

