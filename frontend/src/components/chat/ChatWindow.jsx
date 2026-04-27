import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Send, Check, CheckCheck } from 'lucide-react';
import { chatApi } from '../../utils/api';
import { useAuth } from '../../hooks/useAuth';
import styles from './ChatWindow.module.css';

const POLL_MS = 3000;

export function ChatWindow({ peerId, peerName }) {
  const { user: me } = useAuth();
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState('');
  const bottomRef = useRef(null);
  const listRef = useRef(null);
  const fetchingRef = useRef(false);
  const isAtBottomRef = useRef(true);

  const handleScroll = () => {
    const el = listRef.current;
    if (!el) return;
    isAtBottomRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  };

  const fetchMessages = useCallback(() => {
    if (!peerId || fetchingRef.current) return Promise.resolve();
    fetchingRef.current = true;
    return chatApi.getMessages(peerId)
      .then((d) => setMessages(d.messages || []))
      .catch(() => {})
      .finally(() => { fetchingRef.current = false; });
  }, [peerId]);

  useEffect(() => {
    if (!peerId) return;
    setMessages([]);
    setSendError('');
    setLoading(true);
    fetchingRef.current = false;
    isAtBottomRef.current = true;
    fetchMessages().finally(() => {
      setLoading(false);
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'auto' }), 50);
    });
    const timer = setInterval(fetchMessages, POLL_MS);
    return () => clearInterval(timer);
  }, [peerId, fetchMessages]);

  // Auto-scroll only when user is already near the bottom
  useEffect(() => {
    if (isAtBottomRef.current) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim() || sending) return;
    const content = text.trim();
    setText('');
    setSendError('');
    setSending(true);
    try {
      const d = await chatApi.sendMessage(peerId, content);
      setMessages((prev) =>
        prev.some((m) => m.id === d.message.id) ? prev : [...prev, d.message]
      );
      isAtBottomRef.current = true;
    } catch (_) {
      setText(content);
      setSendError('Failed to send. Please try again.');
    }
    setSending(false);
  };

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(e); }
  };

  if (!peerId) {
    return (
      <div className={styles.placeholder}>
        <div className={styles.placeholderIcon}><Send size={32} /></div>
        <p>Select a conversation to start messaging</p>
      </div>
    );
  }

  return (
    <div className={styles.window}>
      <div className={styles.windowHeader}>
        <div className={styles.peerAvatar}>
          {peerName?.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase() || '?'}
        </div>
        <div className={styles.peerInfo}>
          <span className={styles.peerName}>{peerName}</span>
          <span className={styles.peerStatus}>Secure encrypted chat</span>
        </div>
      </div>

      <div className={styles.messageList} ref={listRef} onScroll={handleScroll}>
        {loading && <div className={styles.loadingMsg}>Loading messages…</div>}
        {!loading && messages.length === 0 && (
          <div className={styles.emptyChat}>
            <p>No messages yet. Say hello to {peerName}!</p>
          </div>
        )}
        {messages.map((m) => {
          const isSelf = m.sender_id === me?.id;
          return (
            <motion.div
              key={m.id}
              className={`${styles.msgRow} ${isSelf ? styles.selfRow : styles.peerRow}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
            >
              <div className={`${styles.bubble} ${isSelf ? styles.selfBubble : styles.peerBubble}`}>
                <div className={styles.bubbleText}>{m.content}</div>
                <div className={styles.bubbleMeta}>
                  <span>{new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  {isSelf && (m.read_at ? <CheckCheck size={12} className={styles.read} /> : <Check size={12} className={styles.sent} />)}
                </div>
              </div>
            </motion.div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {sendError && <div className={styles.sendError}>{sendError}</div>}
      <form className={styles.inputBar} onSubmit={handleSend}>
        <textarea
          className={styles.input}
          placeholder={`Message ${peerName}…`}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKey}
          rows={1}
          maxLength={2000}
        />
        <button type="submit" className={styles.sendBtn} disabled={sending || !text.trim()}>
          <Send size={16} />
        </button>
      </form>
    </div>
  );
}
