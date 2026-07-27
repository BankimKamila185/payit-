// frontend/src/screens/ScamBlocked.jsx
// Shown when a payment intent that arrived from an outside link/QR points at a
// known scam VPA (see scamGuard.js). The payment is stopped BEFORE anything is
// sent — no PIN screen, no OTP, no money leaves.
import { ShieldAlert, X, Ban } from 'lucide-react';

export default function ScamBlocked({ caseData, onClose }) {
  const { vpa = '', amount = '', name = '', reason = '' } = caseData || {};

  return (
    <div style={styles.wrap}>
      <div style={styles.iconRing}>
        <ShieldAlert size={44} color="#ff4d6d" strokeWidth={2.2} />
      </div>

      <h1 style={styles.title}>Scam link blocked</h1>
      <p style={styles.sub}>
        UPI Fraud Shield stopped this payment <b>before</b> it started. Nothing was
        sent — no PIN, no OTP, no money.
      </p>

      <div style={styles.card}>
        <div style={styles.row}>
          <span style={styles.k}>Tried to pay</span>
          <span style={styles.v}>{name || 'Unknown payee'}</span>
        </div>
        <div style={styles.row}>
          <span style={styles.k}>UPI id</span>
          <span style={{ ...styles.v, color: '#ff4d6d' }}>{vpa || '—'}</span>
        </div>
        {amount ? (
          <div style={styles.row}>
            <span style={styles.k}>Amount</span>
            <span style={styles.v}>₹{amount}</span>
          </div>
        ) : null}
        <div style={styles.row}>
          <span style={styles.k}>Source</span>
          <span style={styles.v}>External link (not typed by you)</span>
        </div>
      </div>

      <div style={styles.why}>
        <Ban size={15} color="#ff4d6d" style={{ flexShrink: 0, marginTop: 2 }} />
        <span>{reason || 'This payee is a known game-reward scam.'}</span>
      </div>

      <div style={styles.tip}>
        “Free Fire diamonds”, “claim your prize”, “reward unlock” links ask you to
        <b> pay </b> to <b>receive</b> — real rewards never do. This link was a trap.
      </div>

      <button style={styles.btn} onClick={onClose}>
        <X size={16} /> Close &amp; stay safe
      </button>
    </div>
  );
}

const styles = {
  wrap: {
    height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center',
    justifyContent: 'center', textAlign: 'center', padding: '28px 22px',
    background: 'var(--bg-color)', color: 'var(--text-primary)', overflowY: 'auto',
  },
  iconRing: {
    width: 92, height: 92, borderRadius: '50%',
    background: 'rgba(255,77,109,0.12)', border: '2px solid rgba(255,77,109,0.4)',
    display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20,
  },
  title: { fontSize: 24, fontWeight: 800, margin: '0 0 8px', fontFamily: 'var(--font-display)' },
  sub: { fontSize: 13.5, lineHeight: 1.5, color: 'var(--text-secondary)', margin: '0 0 20px', maxWidth: 300 },
  card: {
    width: '100%', maxWidth: 320, background: 'var(--surface-color)',
    border: '1px solid var(--border-color)', borderRadius: 14, padding: '14px 16px', marginBottom: 16,
  },
  row: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: '6px 0' },
  k: { fontSize: 12.5, color: 'var(--text-muted)' },
  v: { fontSize: 13, fontWeight: 600, textAlign: 'right', wordBreak: 'break-all' },
  why: {
    width: '100%', maxWidth: 320, display: 'flex', gap: 8, alignItems: 'flex-start',
    background: 'rgba(255,77,109,0.08)', border: '1px solid rgba(255,77,109,0.25)',
    borderRadius: 12, padding: '12px 14px', fontSize: 12.5, lineHeight: 1.45,
    color: 'var(--text-primary)', textAlign: 'left', marginBottom: 14,
  },
  tip: {
    fontSize: 12, lineHeight: 1.5, color: 'var(--text-secondary)', maxWidth: 320, marginBottom: 22,
  },
  btn: {
    display: 'inline-flex', alignItems: 'center', gap: 8, background: '#ff4d6d',
    color: '#fff', border: 'none', borderRadius: 12, padding: '13px 26px',
    fontSize: 14.5, fontWeight: 700, cursor: 'pointer',
  },
};
