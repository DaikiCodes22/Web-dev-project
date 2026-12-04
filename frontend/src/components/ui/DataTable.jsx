/** Shared table: uppercase header labels, dashed row dividers, optional right-aligned columns. */
export default function DataTable({ columns, rows, rowKey = (r) => r.id, empty = 'Nothing to show yet.', minWidth = 720 }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left" style={{ minWidth }}>
        <thead>
          <tr className="border-b border-line">
            {columns.map((c) => (
              <th key={c.header} className={`px-6 py-3 text-[11px] font-medium uppercase tracking-[0.08em] text-mut ${c.align === 'right' ? 'text-right' : ''} ${c.className || ''}`} style={c.width ? { width: c.width } : undefined}>{c.header}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={rowKey(r)} className="border-b border-dashed border-line last:border-0">
              {columns.map((c) => (
                <td key={c.header} className={`px-6 py-4 align-middle text-sm ${c.align === 'right' ? 'text-right' : ''}`}>{c.render ? c.render(r) : r[c.key]}</td>
              ))}
            </tr>
          ))}
          {!rows.length && <tr><td colSpan={columns.length} className="px-6 py-12 text-center text-mut">{empty}</td></tr>}
        </tbody>
      </table>
    </div>
  );
}
