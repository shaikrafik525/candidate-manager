export default function ErrorBanner({ message, onRetry }) {
  if (!message) return null;
  return (
    <div className="banner error" role="alert">
      {message} {onRetry && <button className="link" onClick={onRetry}>Retry</button>}
    </div>
  );
}
