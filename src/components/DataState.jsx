// Shows loading, error or empty text, otherwise the children.
export default function DataState({ loading, error, isEmpty, emptyText, onRetry, children }) {
  if (loading) return <p className="data-state">Loading…</p>;

  if (error) {
    return (
      <div className="data-state data-state--error" role="alert">
        <p>{error.message}</p>
        {onRetry && (
          <button type="button" className="link-btn" onClick={onRetry}>
            Try again
          </button>
        )}
      </div>
    );
  }

  if (isEmpty) return <p className="data-state">{emptyText}</p>;

  return children;
}