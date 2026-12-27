import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Icon } from './ui';

/** A large area to drop files on, tap, or paste into. The real file field lies over it, so keyboards and screen readers use it too. */
export default function DropZone({ icon, title, hint, accept, multiple, disabled, label, describedBy, paste, onFiles }: {
  icon: string; title: ReactNode; hint: ReactNode; accept: string; multiple?: boolean; disabled?: boolean; label: string; describedBy?: string; paste?: boolean; onFiles: (files: File[]) => void;
}) {
  const [over, setOver] = useState(false);
  const act = useRef(onFiles);
  act.current = onFiles;
  useEffect(() => {
    if (!paste || disabled) return;
    const take = (e: ClipboardEvent) => { const files = [...(e.clipboardData?.files ?? [])]; if (files.length) { e.preventDefault(); act.current(files); } };
    window.addEventListener('paste', take);
    return () => window.removeEventListener('paste', take);
  }, [paste, disabled]);
  return (
    <div className={`zone${over ? ' over' : ''}${disabled ? ' full' : ''}`}
      onDragOver={(e) => { e.preventDefault(); if (!disabled) setOver(true); }} onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); if (!disabled) onFiles([...e.dataTransfer.files]); }}>
      <span className="zone-icon" aria-hidden="true"><Icon name={icon} size={28} /></span>
      <strong>{over ? 'Let go to add' : title}</strong>
      <span>{hint}</span>
      <input type="file" aria-label={label} aria-describedby={describedBy} accept={accept} multiple={multiple} disabled={disabled} onChange={(e) => { onFiles([...(e.target.files ?? [])]); e.target.value = ''; }} />
    </div>
  );
}
