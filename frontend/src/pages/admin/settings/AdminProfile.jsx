import { useState } from 'react';
import { Check } from 'lucide-react';
import Badge from '../../../components/ui/Badge.jsx';
import Button from '../../../components/ui/Button.jsx';
import Card from '../../../components/ui/Card.jsx';
import { Field, Input } from '../../../components/ui/Field.jsx';
import { Notice } from '../../../components/ui/States.jsx';
import { useAuth } from '../../../context/AuthContext.jsx';
import { changePassword, updateProfile } from '../../../services/settings.service.js';
import { TOKEN_KEY, errMsg } from '../../../services/api.js';
import { PERMISSION_LABELS, ROLE_LABEL, ROLE_TONE } from '../../../utils/settings.js';

export default function AdminProfile() {
  const { user, refresh } = useAuth();
  const [form, setForm] = useState({ fullName: user.fullName || '', email: user.email || '', phone: user.phone || '' });
  const [profileMsg, setProfileMsg] = useState(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [pwMsg, setPwMsg] = useState(null);
  const [savingPw, setSavingPw] = useState(false);

  const saveProfile = async (e) => {
    e.preventDefault(); setSavingProfile(true); setProfileMsg(null);
    try { await updateProfile(form); await refresh(); setProfileMsg({ tone: 'green', text: 'Profile saved.' }); }
    catch (err) { setProfileMsg({ tone: 'red', text: errMsg(err) }); } finally { setSavingProfile(false); }
  };

  const savePassword = async (e) => {
    e.preventDefault(); setPwMsg(null);
    if (pw.newPassword.length < 8) return setPwMsg({ tone: 'red', text: 'The new password must be at least 8 characters.' });
    if (pw.newPassword !== pw.confirm) return setPwMsg({ tone: 'red', text: 'The new passwords do not match.' });
    setSavingPw(true);
    try {
      const res = await changePassword({ currentPassword: pw.currentPassword, newPassword: pw.newPassword });
      localStorage.setItem(TOKEN_KEY, res.token); // the old token no longer works, so keep this session on the new one
      await refresh();
      setPw({ currentPassword: '', newPassword: '', confirm: '' });
      setPwMsg({ tone: 'green', text: res.message });
    } catch (err) { setPwMsg({ tone: 'red', text: errMsg(err) }); } finally { setSavingPw(false); }
  };

  return (
    <div className="grid gap-4">
      <div>
        <h1 className="font-cond text-[30px] font-semibold leading-none">User Profile</h1>
        <p className="mt-1.5 text-[13px] text-mut">Your sign-in details. Your email is your username.</p>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-6">
          <form onSubmit={saveProfile} className="grid gap-3.5">
            <h2 className="text-[15px] font-semibold">Profile</h2>
            <Field label="Full name"><Input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} required /></Field>
            <Field label="Username (sign-in email)"><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required autoComplete="username" /></Field>
            <Field label="Mobile number"><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
            {profileMsg && <Notice tone={profileMsg.tone}>{profileMsg.text}</Notice>}
            <div><Button type="submit" variant="primary" disabled={savingProfile}>{savingProfile ? 'Saving…' : 'Save profile'}</Button></div>
          </form>
        </Card>

        <Card className="p-6">
          <form onSubmit={savePassword} className="grid gap-3.5">
            <h2 className="text-[15px] font-semibold">Change password</h2>
            <Field label="Current password"><Input type="password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} autoComplete="current-password" required /></Field>
            <Field label="New password" hint="At least 8 characters. Changing it signs you out on other devices."><Input type="password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} autoComplete="new-password" required /></Field>
            <Field label="Confirm new password"><Input type="password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} autoComplete="new-password" required /></Field>
            {pwMsg && <Notice tone={pwMsg.tone}>{pwMsg.text}</Notice>}
            <div><Button type="submit" variant="primary" disabled={savingPw}>{savingPw ? 'Updating…' : 'Update password'}</Button></div>
          </form>
        </Card>
      </div>

      <Card className="p-6">
        <div className="flex items-center gap-2.5"><h2 className="text-[15px] font-semibold">Your access</h2><Badge tone={ROLE_TONE[user.role]}>{ROLE_LABEL[user.role]}</Badge></div>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2">
          {user.permissions.map((p) => <li key={p} className="flex items-center gap-2 text-[13px]"><Check size={15} className="text-ok" />{PERMISSION_LABELS[p] || p}</li>)}
        </ul>
      </Card>
    </div>
  );
}
