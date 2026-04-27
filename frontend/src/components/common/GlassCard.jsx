import React from 'react';
import clsx from 'clsx';
import styles from './GlassCard.module.css';

export function GlassCard({ children, className, ...props }) {
  return (
    <div className={clsx(styles.glass, className)} {...props}>
      {children}
    </div>
  );
}
