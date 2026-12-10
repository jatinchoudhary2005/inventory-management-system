import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { MoreVertical } from 'lucide-react';

/**
 * The "three dots" menu at the end of a table row.
 * items = [{ label, icon, onClick, danger?, hidden? }]
 * It is drawn with a portal so the table's scroll area never clips it.
 */
export default function ActionMenu({ items }) {
  const [pos, setPos] = useState(null);
  const btnRef = useRef(null);
  const visible = items.filter((i) => !i.hidden);

  useEffect(() => {
    if (!pos) return undefined;
    const close = () => setPos(null);
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    return () => {
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
    };
  }, [pos]);

  if (visible.length === 0) return <span className="text-slate-300">-</span>;

  const toggle = () => {
    if (pos) return setPos(null);
    const r = btnRef.current.getBoundingClientRect();
    const menuHeight = visible.length * 40 + 16;
    const openUp = r.bottom + menuHeight > window.innerHeight;
    setPos({ top: openUp ? r.top - menuHeight - 4 : r.bottom + 4, right: window.innerWidth - r.right });
  };

  return (
    <>
      <button ref={btnRef} onClick={toggle} className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700" aria-label="Row actions">
        <MoreVertical size={18} />
      </button>
      {pos &&
        createPortal(
          <>
            <div className="fixed inset-0 z-[60]" onClick={() => setPos(null)} />
            <div className="pop-in fixed z-[61] w-44 rounded-xl border border-slate-200 bg-white p-1.5 shadow-pop" style={{ top: pos.top, right: pos.right }}>
              {visible.map((item) => (
                <button
                  key={item.label}
                  onClick={() => {
                    setPos(null);
                    item.onClick();
                  }}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition ${item.danger ? 'text-red-600 hover:bg-red-50' : 'text-slate-700 hover:bg-slate-50'}`}
                >
                  {item.icon && <item.icon size={16} />}
                  {item.label}
                </button>
              ))}
            </div>
          </>,
          document.body
        )}
    </>
  );
}
