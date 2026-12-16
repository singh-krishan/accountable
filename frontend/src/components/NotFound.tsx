import { Link } from 'react-router';
import { EmptyState, Panel } from './ui';

export function NotFound() {
  return (
    <Panel>
      <EmptyState
        action={
          <Link to="/" style={{ color: 'var(--primary-ink)', fontWeight: 600 }}>
            Go to the dashboard
          </Link>
        }
      >
        This page does not exist.
      </EmptyState>
    </Panel>
  );
}
