import React from 'react';
import { useAuth } from '../../hooks/useAuth';
import styles from './TopBar.module.css';

export function TopBar({ title }) {
  const { user } = useAuth();

  const initials = user?.full_name
    ? user.full_name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()
    : (user?.username?.[0] || 'U').toUpperCase();

  return (
    <header className={styles.topbar}>
      <div className={styles.left}>
        <h1 className={styles.title}>{title}</h1>
      </div>
      <div className={styles.right}>
        {user && (
          <div className={styles.userChip}>
            <div className={styles.avatar}>{initials}</div>
            <div className={styles.info}>
              <span className={styles.name}>{user.full_name || user.username}</span>
              <span className={styles.role}>{user.role}</span>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}

