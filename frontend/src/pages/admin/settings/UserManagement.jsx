import { useState } from 'react';
import { Check, Minus } from 'lucide-react';
import Badge from '../../../components/ui/Badge.jsx';
import Button from '../../../components/ui/Button.jsx';
import Card from '../../../components/ui/Card.jsx';
import DataTable from '../../../components/ui/DataTable.jsx';
import { Field, Input, Select } from '../../../components/ui/Field.jsx';
import Modal from '../../../components/ui/Modal.jsx';
import { ErrorBox, Notice, Spinner } from '../../../components/ui/States.jsx';
import { useAuth } from '../../../context/AuthContext.jsx';
import { useAsync } from '../../../hooks/useAsync.js';
import { createStaff, getRoles, listStaff, resetStaffPassword, updateStaff } from '../../../services/settings.service.js';
import { errMsg } from '../../../services/api.js';
import { PERMISSION_LABELS, ROLE_LABEL, ROLE_TONE, fmtDateTime } from '../../../utils/settings.js';

function StaffModal({ staff, roles, onClose, onSaved }) {
  const editing = !!staff;
  const [f, setF] = useState({ fullName: staff?.fullName || '', email: staff?.email || '', role: staff?.role || 'staff', password: '', isActive: staff?.isActive ?? true });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));
  const roleInfo = roles.find((r) => r.key === f.role);

  const save = async () => {
    setBusy(true); setError('');
    try {
      if (editing) await updateStaff(staff.id, { fullName: f.fullName, role: f.role, isActive: f.isActive });
      else await createStaff({ fullName: f.fullName, email: f.email, role: f.role, password: f.password });
      onSaved();
    } catch (e) { setError(errMsg(e)); } finally { setBusy(false); }
  };

  return (
    <Modal title={editing ? `Edit ${staff.fullName}` : 'Add staff'} subtitle={editing ? staff.email : 'They sign in with their email and this temporary password.'} onClose={onClose} width="max-w-[520px]"
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={busy || !f.fullName || (!editing && (!f.email || f.password.length < 8))} onClick={save}>{busy ? 'Saving…' : editing ? 'Save changes' : 'Create account'}</Button></>}>
      <div className="grid gap-3.5">
        <Field label="Full name"><Input value={f.fullName} onChange={set('fullName')} autoFocus /></Field>
        {!editing && <Field label="Email (their username)"><Input type="email" value={f.email} onChange={set('email')} /></Field>}
        <Field label="Role" hint={roleInfo?.description}><Select value={f.role} onChange={set('role')} options={roles.map((r) => ({ value: r.key, label: r.label }))} /></Field>
        {!editing && <Field label="Temporary password" hint="At least 8 characters. Ask them to change it from Admin Profile."><Input type="text" value={f.password} onChange={set('password')} autoComplete="off" /></Field>}
        {editing && <label className="flex items-center gap-2 text-[13px] text-ink"><input type="checkbox" checked={f.isActive} onChange={(e) => setF((s) => ({ ...s, isActive: e.target.checked }))} /> Account is active (untick to block sign-in)</label>}
        {error && <Notice tone="red">{error}</Notice>}
      </div>
    </Modal>
  );
}

function ResetModal({ staff, onClose, onSaved }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true); setError('');
    try { await resetStaffPassword(staff.id, password); onSaved(); } catch (e) { setError(errMsg(e)); } finally { setBusy(false); }
  };
  return (
    <Modal title={`Reset password for ${staff.fullName}`} subtitle="They will be signed out everywhere." onClose={onClose} width="max-w-[480px]"
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={busy || password.length < 8} onClick={save}>{busy ? 'Saving…' : 'Reset password'}</Button></>}>
      <Field label="New temporary password" hint="At least 8 characters."><Input type="text" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="off" autoFocus /></Field>
      {error && <div className="mt-3"><Notice tone="red">{error}</Notice></div>}
    </Modal>
  );
}

export default function UserManagement() {
  const { user: me } = useAuth();
  const users = useAsync(listStaff, []);
  const roles = useAsync(getRoles, []);
  const [modal, setModal] = useState(null); // { type: 'edit' | 'reset', staff } | { type: 'add' }
  const [notice, setNotice] = useState('');
  const done = (msg) => { setModal(null); setNotice(msg); users.reload(); };

  const columns = [
    { header: 'Name', render: (u) => <div className="flex items-center gap-2"><div><p className="font-medium">{u.fullName}</p><p className="text-xs text-mut">{u.email}</p></div>{u.id === me.id && <Badge tone="neutral">You</Badge>}</div> },
    { header: 'Role', render: (u) => <Badge tone={ROLE_TONE[u.role]}>{ROLE_LABEL[u.role]}</Badge> },
    { header: 'Status', render: (u) => <Badge tone={u.isActive ? 'green' : 'neutral'}>{u.isActive ? 'Active' : 'Deactivated'}</Badge> },
    { header: 'Last sign-in', render: (u) => <span className="text-mut">{u.lastLoginAt ? fmtDateTime(u.lastLoginAt) : 'Never'}</span> },
    { header: 'Actions', render: (u) => (
      <div className="flex gap-1.5">
        {u.id !== me.id && <Button size="sm" onClick={() => setModal({ type: 'edit', staff: u })}>Edit</Button>}
        <Button size="sm" onClick={() => setModal({ type: 'reset', staff: u })}>Reset password</Button>
      </div>) },
  ];

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="font-cond text-[30px] font-semibold leading-none">User Management</h1><p className="mt-1.5 text-[13px] text-mut">Add staff and choose what each role is allowed to do.</p></div>
        <Button variant="primary" pill onClick={() => setModal({ type: 'add' })} disabled={!roles.data}>+ Add staff</Button>
      </div>
      {notice && <Notice tone="green">{notice}</Notice>}
      <Card className="rounded-2xl">
        <h2 className="px-6 py-5 text-[17px] font-semibold">Staff accounts</h2>
        {users.error ? <div className="px-6 pb-6"><ErrorBox message={users.error} onRetry={users.reload} /></div> : !users.data ? <Spinner /> : <DataTable columns={columns} rows={users.data.data} minWidth={760} />}
      </Card>

      <Card className="rounded-2xl">
        <div className="px-6 py-5"><h2 className="text-[17px] font-semibold">What each role can do</h2></div>
        {!roles.data ? <Spinner /> : (
          <DataTable minWidth={620} rowKey={(p) => p.key} rows={roles.data.permissions}
            columns={[{ header: 'Permission', render: (p) => PERMISSION_LABELS[p.key] || p.label },
              ...roles.data.roles.map((r) => ({ header: r.label, align: 'right', render: (p) => (r.permissions.includes(p.key) ? <Check size={16} className="ml-auto text-ok" aria-label="Allowed" /> : <Minus size={16} className="ml-auto text-mut/50" aria-label="Not allowed" />) }))]} />
        )}
      </Card>

      {modal?.type === 'add' && roles.data && <StaffModal roles={roles.data.roles} onClose={() => setModal(null)} onSaved={() => done('Staff account created.')} />}
      {modal?.type === 'edit' && roles.data && <StaffModal staff={modal.staff} roles={roles.data.roles} onClose={() => setModal(null)} onSaved={() => done('Changes saved.')} />}
      {modal?.type === 'reset' && <ResetModal staff={modal.staff} onClose={() => setModal(null)} onSaved={() => done(`Password reset for ${modal.staff.fullName}.`)} />}
    </div>
  );
}
