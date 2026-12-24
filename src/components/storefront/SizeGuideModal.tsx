'use client';

import { X } from 'lucide-react';

interface SizeGuideModalProps {
  open: boolean;
  onClose: () => void;
  sizingChartJson?: string | null;
  title: string;
}

const DEFAULT_ROWS = [
  { size: 'XS', chest: '86–91', waist: '71–76', hip: '88–93', length: '108' },
  { size: 'S', chest: '92–97', waist: '77–82', hip: '94–99', length: '110' },
  { size: 'M', chest: '98–103', waist: '83–88', hip: '100–105', length: '112' },
  { size: 'L', chest: '104–110', waist: '89–95', hip: '106–112', length: '114' },
  { size: 'XL', chest: '111–118', waist: '96–103', hip: '113–120', length: '116' },
];

export function SizeGuideModal({ open, onClose, sizingChartJson, title }: SizeGuideModalProps) {
  if (!open) return null;

  let unit = 'cm';
  let rows = DEFAULT_ROWS;
  if (sizingChartJson) {
    try {
      const parsed = JSON.parse(sizingChartJson);
      if (parsed.unit) unit = parsed.unit;
      if (Array.isArray(parsed.rows)) rows = parsed.rows;
    } catch {
      // use default
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="fixed inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-xl rounded-2xl bg-white p-8 shadow-2xl animate-scale-in">
        <div className="flex items-start justify-between">
          <div>
            <p className="label-micro">Sizing Architecture</p>
            <h3 className="mt-1 text-xl font-medium tracking-tight">{title}</h3>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full hover:bg-noir-surface"
            aria-label="Close size guide"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-3 text-xs text-noir-muted">
          Measurements listed in {unit}. Between sizes? Select your standard size or enable Bespoke Measurements on eligible tailoring pieces.
        </p>

        <div className="mt-6 overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead>
              <tr className="hairline-b text-[11px] uppercase tracking-[0.12em] text-noir-muted">
                <th className="py-3 font-medium">Size</th>
                <th className="py-3 font-medium">{unit === 'cm' ? 'Chest' : 'UK'}</th>
                <th className="py-3 font-medium">{unit === 'cm' ? 'Waist' : 'US'}</th>
                <th className="py-3 font-medium">{unit === 'cm' ? 'Hip' : 'Foot'}</th>
                <th className="py-3 font-medium">{unit === 'cm' ? 'Length' : 'Fit'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/6">
              {rows.map((r) => (
                <tr key={r.size}>
                  <td className="py-3 font-medium text-noir-ink">{r.size}</td>
                  <td className="py-3 text-noir-muted">{r.chest}</td>
                  <td className="py-3 text-noir-muted">{r.waist}</td>
                  <td className="py-3 text-noir-muted">{r.hip}</td>
                  <td className="py-3 text-noir-muted">{r.length}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
