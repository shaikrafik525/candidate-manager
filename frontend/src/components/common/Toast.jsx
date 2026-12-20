import Icon from './Icon.jsx';

export default function Toast({ toast }) {
  if (!toast) return null;
  return (
    <div className={`toast ${toast.kind}`} role="status">
      <Icon name={toast.kind === 'error' ? 'alert' : 'check'} size={18} />
      {toast.text}
    </div>
  );
}
