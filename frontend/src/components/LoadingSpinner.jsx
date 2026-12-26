import { Loader2 } from 'lucide-react';

export const FeedSkeleton = ({ count = 3 }) => {
  return (
    <div className="feed-posts-list" aria-busy="true" aria-label="Loading posts">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="skeleton-card">
          <div className="skeleton-row">
            <div className="skeleton-circle skeleton-shimmer" />
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div className="skeleton-line skeleton-shimmer" style={{ width: '36%' }} />
              <div className="skeleton-line skeleton-shimmer" style={{ width: '22%' }} />
            </div>
          </div>
          <div className="skeleton-line skeleton-shimmer" style={{ width: '92%', marginBottom: 8 }} />
          <div className="skeleton-line skeleton-shimmer" style={{ width: '74%' }} />
          {idx === 0 && <div className="skeleton-block skeleton-shimmer" />}
        </div>
      ))}
    </div>
  );
};

const LoadingSpinner = ({ label = 'Loading...', fullScreen = false }) => {
  return (
    <div
      className="spinner-wrap"
      style={fullScreen ? { minHeight: '70vh' } : undefined}
      role="status"
      aria-live="polite"
    >
      <Loader2 size={28} className="spinner-icon" />
      <span>{label}</span>
    </div>
  );
};

export default LoadingSpinner;
