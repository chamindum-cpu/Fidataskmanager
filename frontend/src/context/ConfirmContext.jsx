import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AlertTriangle, HelpCircle, X } from 'lucide-react';

const ConfirmContext = createContext(null);

export function ConfirmProvider({ children }) {
  const [dialog, setDialog] = useState(null);
  const [inputVal, setInputVal] = useState('');
  const resolverRef = useRef(null);
  const inputRef = useRef(null);

  const closeWith = useCallback((result) => {
    const resolve = resolverRef.current;
    resolverRef.current = null;
    setDialog(null);
    if (resolve) resolve(result);
  }, []);

  const confirm = useCallback((optionsOrMessage) => {
    const opts = typeof optionsOrMessage === 'string'
      ? { message: optionsOrMessage }
      : (optionsOrMessage || {});

    return new Promise((resolve) => {
      resolverRef.current = resolve;
      setDialog({
        mode: 'confirm',
        title: opts.title || 'Please Confirm',
        message: opts.message || 'Are you sure you want to continue?',
        confirmText: opts.confirmText || 'Confirm',
        cancelText: opts.cancelText || 'Cancel',
        variant: opts.variant || 'danger', // 'danger' | 'primary'
      });
    });
  }, []);

  const prompt = useCallback((optionsOrMessage, defaultValue = '') => {
    const opts = typeof optionsOrMessage === 'string'
      ? { message: optionsOrMessage, defaultValue }
      : (optionsOrMessage || {});

    return new Promise((resolve) => {
      resolverRef.current = resolve;
      setInputVal(opts.defaultValue ?? '');
      setDialog({
        mode: 'prompt',
        title: opts.title || 'Enter Value',
        message: opts.message || '',
        placeholder: opts.placeholder || 'Type here...',
        confirmText: opts.confirmText || 'Save',
        cancelText: opts.cancelText || 'Cancel',
      });
    });
  }, []);

  useEffect(() => {
    if (!dialog) return;
    if (dialog.mode === 'prompt') {
      setTimeout(() => inputRef.current?.focus(), 20);
    }
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        closeWith(dialog.mode === 'prompt' ? null : false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dialog, closeWith]);

  const isDanger = dialog?.mode === 'confirm' && dialog?.variant === 'danger';

  return (
    <ConfirmContext.Provider value={{ confirm, prompt }}>
      {children}
      {dialog && (
        <div
          className="sf-modal-overlay"
          style={{ zIndex: 1500 }}
          onClick={() => closeWith(dialog.mode === 'prompt' ? null : false)}
        >
          <div
            className="sf-card"
            style={{
              width: '100%',
              maxWidth: 430,
              overflow: 'hidden',
              boxShadow: '0 24px 60px rgba(0,0,0,0.28)',
              border: '1px solid var(--border-strong)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                height: 4,
                background: 'linear-gradient(90deg, #71BD43 0%, #18A5DD 35%, #F5C518 70%, #E34422 100%)',
              }}
            />

            <div style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 12,
                      display: 'grid',
                      placeItems: 'center',
                      flexShrink: 0,
                      background: isDanger ? 'rgba(227, 68, 34, 0.14)' : 'rgba(24, 165, 221, 0.14)',
                      color: isDanger ? '#E34422' : '#18A5DD',
                    }}
                  >
                    {isDanger ? <AlertTriangle size={20} /> : <HelpCircle size={20} />}
                  </div>
                  <div>
                    <h3 style={{ fontSize: 16, fontWeight: 800, margin: 0 }}>{dialog.title}</h3>
                  </div>
                </div>
                <button
                  type="button"
                  className="sf-icon-btn"
                  style={{ width: 32, height: 32 }}
                  onClick={() => closeWith(dialog.mode === 'prompt' ? null : false)}
                >
                  <X size={15} />
                </button>
              </div>

              {dialog.message && (
                <p style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.5, margin: 0 }}>
                  {dialog.message}
                </p>
              )}

              {dialog.mode === 'prompt' ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    closeWith(inputVal);
                  }}
                  style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
                >
                  <input
                    ref={inputRef}
                    className="sf-input"
                    placeholder={dialog.placeholder}
                    value={inputVal}
                    onChange={(e) => setInputVal(e.target.value)}
                  />
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                    <button
                      type="button"
                      className="sf-btn sf-btn-secondary sf-btn-sm"
                      onClick={() => closeWith(null)}
                    >
                      {dialog.cancelText}
                    </button>
                    <button type="submit" className="sf-btn sf-btn-primary sf-btn-sm">
                      {dialog.confirmText}
                    </button>
                  </div>
                </form>
              ) : (
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
                  <button
                    type="button"
                    className="sf-btn sf-btn-secondary sf-btn-sm"
                    onClick={() => closeWith(false)}
                  >
                    {dialog.cancelText}
                  </button>
                  <button
                    type="button"
                    className={`sf-btn sf-btn-sm ${isDanger ? 'sf-btn-danger' : 'sf-btn-primary'}`}
                    style={isDanger ? { background: '#E34422', color: '#fff', borderColor: '#E34422' } : undefined}
                    onClick={() => closeWith(true)}
                  >
                    {dialog.confirmText}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  );
}

export const useConfirm = () => useContext(ConfirmContext);
