import { useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import Button from './Button.jsx';
import { downloadReportCsv } from '../../services/admin.service.js';

/** Triggers a CSV download from `/admin/reports/:type` using current page filters. */
export default function ExportCsvButton({
  type,
  params,
  label = 'Export CSV',
  variant = 'secondary',
  size = 'sm',
  pill = false,
  className = '',
  onError,
}) {
  const [busy, setBusy] = useState(false);

  const handleExport = async () => {
    setBusy(true);
    try {
      await downloadReportCsv(type, params);
    } catch (err) {
      if (onError) onError(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button
      variant={variant}
      size={size}
      pill={pill}
      disabled={busy}
      onClick={handleExport}
      className={className}
    >
      {busy ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
      {busy ? 'Exporting…' : label}
    </Button>
  );
}
