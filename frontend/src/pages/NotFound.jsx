import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

const NotFound = () => {
  return (
    <main className="not-found-page">
      <div className="not-found-code">404</div>
      <h1>Page not found</h1>
      <p style={{ color: 'var(--muted)', maxWidth: 420 }}>
        The page you are looking for does not exist or may have been moved.
      </p>
      <Link to="/" className="btn btn-primary">
        <ArrowLeft size={17} />
        <span>Back to Social Feed</span>
      </Link>
    </main>
  );
};

export default NotFound;
