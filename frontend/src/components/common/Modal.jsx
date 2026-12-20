import { useEscapeKey } from '../../hooks/useEscapeKey.js';
import Icon from './Icon.jsx';

export default function Modal({ title, onClose, wide = false, children }) {
  useEscapeKey(onClose);

  const closeWhenBackdropClicked = (event) => {
    if (event.target === event.currentTarget) onClose();
  };

  return (
    <div className="overlay" onMouseDown={closeWhenBackdropClicked}>
      <div className={`modal ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <header>
          <h2>{title}</h2>
          <button className="icon" onClick={onClose} aria-label="Close"><Icon name="close" /></button>
        </header>
        {children}
      </div>
    </div>
  );
}
