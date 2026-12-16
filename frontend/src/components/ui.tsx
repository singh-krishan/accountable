import type { ButtonHTMLAttributes, ReactNode } from 'react';
import styles from './ui.module.css';

type Variant = 'primary' | 'secondary' | 'plain' | 'danger';

export function Button({
  variant = 'secondary',
  size,
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: 'small' }) {
  const classes = [styles.button, styles[variant], size === 'small' ? styles.small : '', className ?? ''].join(' ');
  return <button type="button" className={classes} {...props} />;
}

export function IconButton({
  label,
  danger,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; danger?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`${styles.button} ${styles.icon} ${danger ? styles.iconDanger : ''}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function Panel({
  title,
  sub,
  actions,
  children,
  className,
  ...rest
}: {
  title?: ReactNode;
  sub?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
  className?: string;
  'aria-label'?: string;
}) {
  return (
    <section
      className={`${styles.panel} ${className ?? ''}`}
      aria-label={rest['aria-label'] ?? (typeof title === 'string' ? title : undefined)}
    >
      {(title || actions) && (
        <div className={styles.panelHead}>
          <div>
            {title && <h2>{title}</h2>}
            {sub && <p className={styles.panelSub}>{sub}</p>}
          </div>
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

export function PageHeader({
  title,
  sub,
  actions,
  eyebrow,
}: {
  title: ReactNode;
  sub?: ReactNode;
  actions?: ReactNode;
  eyebrow?: ReactNode;
}) {
  return (
    <header className={styles.pageHead}>
      <div>
        {eyebrow}
        <h1>{title}</h1>
        {sub && <p className={styles.pageSub}>{sub}</p>}
      </div>
      {actions && <div className={styles.pageActions}>{actions}</div>}
    </header>
  );
}

export function Badge({
  children,
  color,
  ink,
  pill,
  title,
}: {
  children: ReactNode;
  color: string;
  ink: string;
  pill?: boolean;
  title?: string;
}) {
  return (
    <span
      className={`${styles.badge} ${pill ? styles.pill : ''}`}
      style={{ background: color, color: ink }}
      title={title}
    >
      {children}
    </span>
  );
}

export function EmptyState({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className={styles.empty}>
      <p>{children}</p>
      {action}
    </div>
  );
}

export function Facts({ items }: { items: { label: string; value: ReactNode }[] }) {
  return (
    <dl className={styles.facts}>
      {items.map((item) => (
        <div key={item.label} className={styles.fact}>
          <dt className={styles.factLabel}>{item.label}</dt>
          <dd className={styles.factValue}>{item.value ?? '—'}</dd>
        </div>
      ))}
    </dl>
  );
}
