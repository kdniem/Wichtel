import { useEffect, useState } from 'react';

export function PinPad({ onComplete, disabled }: { onComplete: (pin: string) => void; disabled?: boolean }) {
  const [pin, setPin] = useState('');
  useEffect(() => { if (pin.length === 4) { const p = pin; setPin(''); onComplete(p); } }, [pin, onComplete]);
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (disabled) return;
      if (/^[0-9]$/.test(e.key)) setPin((p) => (p.length < 4 ? p + e.key : p));
      else if (e.key === 'Backspace') setPin((p) => p.slice(0, -1));
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [disabled]);
  const press = (d: string) => { if (!disabled) setPin((p) => (p.length < 4 ? p + d : p)); };
  return (
    <div>
      <div className="pin-dots" aria-label={`${pin.length} von 4 Ziffern`}>{[0, 1, 2, 3].map((i) => <i key={i} className={i < pin.length ? 'on' : ''} />)}</div>
      <div className="pin">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => <button key={d} type="button" onClick={() => press(d)}>{d}</button>)}
        <span />
        <button type="button" onClick={() => press('0')}>0</button>
        <button type="button" aria-label="Löschen" onClick={() => setPin((p) => p.slice(0, -1))}>⌫</button>
      </div>
    </div>
  );
}
