import { MessageSquarePlus } from 'lucide-react';

const EmptyState = ({
  title = 'No posts yet',
  description = 'Be the first to share an update, idea, or photo with the community!',
  actionLabel,
  onAction,
}) => {
  return (
    <div className="empty-state">
      <div className="empty-state-icon">
        <MessageSquarePlus size={28} />
      </div>
      <h3>{title}</h3>
      <p>{description}</p>
      {actionLabel && onAction && (
        <button type="button" className="btn btn-primary" onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  );
};

export default EmptyState;
