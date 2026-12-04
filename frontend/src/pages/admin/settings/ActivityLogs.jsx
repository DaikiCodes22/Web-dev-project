import { useEffect, useState } from 'react';
import Badge from '../../../components/ui/Badge.jsx';
import Card from '../../../components/ui/Card.jsx';
import DataTable from '../../../components/ui/DataTable.jsx';
import { Input, Select } from '../../../components/ui/Field.jsx';
import Pagination from '../../../components/ui/Pagination.jsx';
import { ErrorBox } from '../../../components/ui/States.jsx';
import { useAsync, useDebounced } from '../../../hooks/useAsync.js';
import { listLogs } from '../../../services/settings.service.js';
import { ACTION_LABEL, CATEGORY_LABEL, ROLE_LABEL, ROLE_TONE, actionTone, fmtDateTime } from '../../../utils/settings.js';

const LIMIT = 15;
const columns = [
  { header: 'When', render: (l) => <span className="whitespace-nowrap text-mut">{fmtDateTime(l.createdAt)}</span> },
  { header: 'Who', render: (l) => (l.userName
    ? <div className="flex items-center gap-2"><span className="font-medium">{l.userName}</span><Badge tone={ROLE_TONE[l.userRole]}>{ROLE_LABEL[l.userRole] || l.userRole}</Badge></div>
    : <span className="text-mut">Not signed in</span>) },
  { header: 'Action', render: (l) => <Badge tone={actionTone(l.action)}>{ACTION_LABEL[l.action] || l.action}</Badge> },
  { header: 'Details', render: (l) => l.description },
  { header: 'IP address', render: (l) => <span className="text-xs text-mut">{(l.ip || '').replace('::ffff:', '')}</span> },
];

export default function ActivityLogs() {
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const dq = useDebounced(q);
  useEffect(() => setPage(1), [dq, category, from, to]);
  const { data, error, loading, reload } = useAsync(() => listLogs({ q: dq, category, from, to, page, limit: LIMIT }), [dq, category, from, to, page]);

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="font-cond text-[30px] font-semibold leading-none">Activity Logs</h1><p className="mt-1.5 text-[13px] text-mut">Who did what, and when.</p></div>
        <button onClick={reload} className="rounded-lg border border-line bg-white px-3.5 py-2 text-[13px] font-medium hover:bg-row">Refresh</button>
      </div>
      <Card className="rounded-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <Input className="w-full sm:w-64" placeholder="Search person or details" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search logs" />
            <Select className="w-full sm:w-44" value={category} onChange={(e) => setCategory(e.target.value)} placeholder="All activity" options={(data?.meta.categories || []).map((c) => ({ value: c, label: CATEGORY_LABEL[c] || c }))} aria-label="Category" />
          </div>
          <div className="flex items-center gap-2">
            <Input type="date" className="w-36" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="From date" />
            <span className="text-xs text-mut">to</span>
            <Input type="date" className="w-36" value={to} onChange={(e) => setTo(e.target.value)} aria-label="To date" />
          </div>
        </div>
        {error && <div className="px-4 pb-4"><ErrorBox message={error} onRetry={reload} /></div>}
        <div className={loading ? 'opacity-60 transition-opacity' : ''}><DataTable columns={columns} rows={data?.data || []} minWidth={900} empty="No activity matches these filters." /></div>
        {data && <Pagination page={page} limit={LIMIT} total={data.meta.total} onChange={setPage} noun="entries" />}
      </Card>
    </div>
  );
}
