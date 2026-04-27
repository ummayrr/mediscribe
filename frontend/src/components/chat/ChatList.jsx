import React, { useState, useEffect } from 'react';
import { MessageSquare } from 'lucide-react';
import { chatApi } from '../../utils/api';
import styles from './ChatList.module.css';

const POLL_MS = 10000;

export function ChatList({ selectedPeerId, onSelect }) {
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    chatApi.getConversations()
      .then((d) => setConversations(d.conversations || []))
      .catch(() => {})
      .finally(() => setLoading(false));

    const timer = setInterval(() => {
      chatApi.getConversations()
        .then((d) => setConversations(d.conversations || []))
        .catch(() => {});
    }, POLL_MS);
    return () => clearInterval(timer);
  }, []);

  const initials = (name = '') =>
    name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase() || '?';

  return (
    <div className={styles.list}>
      <div className={styles.listHeader}>
        <span className={styles.tag}><MessageSquare size={12} />Messages</span>
      </div>

      {loading && [1, 2, 3].map((i) => (
        <div key={i} className={styles.skeletonRow} />
      ))}

      {!loading && conversations.length === 0 && (
        <div className={styles.empty}>
          <p>No conversations yet</p>
        </div>
      )}

      {conversations.map((c) => (
        <button
          key={c.peer_id}
          className={`${styles.convo} ${selectedPeerId === c.peer_id ? styles.active : ''}`}
          onClick={() => onSelect(c.peer_id, c.peer_name)}
        >
          <div className={styles.avatar}>{initials(c.peer_name)}</div>
          <div className={styles.info}>
            <div className={styles.infoTop}>
              <span className={styles.peerName}>{c.peer_name}</span>
              {c.unread > 0 && <span className={styles.badge}>{c.unread}</span>}
            </div>
            <span className={styles.preview}>{c.last_message || 'No messages yet'}</span>
          </div>
        </button>
      ))}
    </div>
  );
}
