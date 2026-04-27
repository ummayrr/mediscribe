import React, { useState } from 'react';
import { ChatList } from '../components/chat/ChatList';
import { ChatWindow } from '../components/chat/ChatWindow';
import styles from './MessagesPage.module.css';

export default function MessagesPage() {
  const [peerId, setPeerId] = useState(null);
  const [peerName, setPeerName] = useState('');

  const handleSelect = (id, name) => {
    setPeerId(id);
    setPeerName(name);
  };

  return (
    <div className={styles.page}>
      <div className={styles.sidebar}>
        <ChatList selectedPeerId={peerId} onSelect={handleSelect} />
      </div>
      <div className={styles.main}>
        <ChatWindow peerId={peerId} peerName={peerName} />
      </div>
    </div>
  );
}
