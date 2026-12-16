import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { Panel } from './ui';
import styles from './pages.module.css';

/** Shows loading and error states for a query, and the content once data is there. */
export function Loaded<T>({
  query,
  children,
  label,
}: {
  query: UseQueryResult<T>;
  children: (data: T) => ReactNode;
  label: string;
}) {
  if (query.isPending)
    return (
      <Panel>
        <p className={styles.loading}>Loading {label}…</p>
      </Panel>
    );
  if (query.isError)
    return (
      <Panel>
        <p className={styles.loading} role="alert">
          {query.error.message}
        </p>
      </Panel>
    );
  return <>{children(query.data)}</>;
}
