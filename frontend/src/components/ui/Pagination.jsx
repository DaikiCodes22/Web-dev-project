import Button from './Button.jsx';

export default function Pagination({ page, limit, total, onChange, noun = 'results' }) {
  const pages = Math.max(1, Math.ceil(total / limit));
  const from = total ? (page - 1) * limit + 1 : 0;
  return (
    <div className="flex items-center justify-between gap-3 border-t border-line px-6 py-3 text-[13px] text-mut">
      <span>Showing {from}–{Math.min(page * limit, total)} of {total.toLocaleString()} {noun}</span>
      <div className="flex gap-2">
        <Button size="sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>Previous</Button>
        <Button size="sm" disabled={page >= pages} onClick={() => onChange(page + 1)}>Next</Button>
      </div>
    </div>
  );
}
