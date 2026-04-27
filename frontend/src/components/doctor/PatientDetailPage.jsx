import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft, FileText, FolderOpen, MessageCircle,
  Download, AlertCircle,
} from 'lucide-react';
import { doctorApi, reportsApi, chatApi } from '../../utils/api';
import { useAuth } from '../../hooks/useAuth';
import { StatusBadge } from '../common/StatusBadge';
import { formatDateTime } from '../../utils/formatters';
import { containerVariants, itemVariants } from '../../utils/motion';
import styles from './PatientDetailPage.module.css';

const TABS = ['Prescriptions', 'Reports', 'Messages'];

export function PatientDetailPage() {
  const { patientId } = useParams();
  const navigate = useNavigate();
  const { user: me } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState(0);
  const [messages, setMessages] = useState([]);
  const [chatText, setChatText] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);

  const [fetchError, setFetchError] = useState('');

  useEffect(() => {
    setLoading(true);
    setFetchError('');
    doctorApi.getPatient(patientId)
      .then(setData)
      .catch((e) => setFetchError(e.message || 'Failed to load patient'))
      .finally(() => setLoading(false));
  }, [patientId]);

  useEffect(() => {
    if (tab === 2) {
      chatApi.getMessages(patientId).then((d) => setMessages(d.messages || []));
    }
  }, [tab, patientId]);

  const sendMsg = async (e) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    setSendingMsg(true);
    try {
      const d = await chatApi.sendMessage(patientId, chatText.trim());
      setMessages((prev) => [...prev, d.message]);
      setChatText('');
    } catch (_) {}
    setSendingMsg(false);
  };

  if (loading) return <div className={styles.loading}>Loading…</div>;
  if (!data) return (
    <div className={styles.error}>
      <AlertCircle size={32} />
      <p>{fetchError || 'Patient not found or not linked to your account.'}</p>
      <button className={styles.backBtn} onClick={() => navigate('/doctor/patients')}>
        <ArrowLeft size={14} /> Back to Patients
      </button>
    </div>
  );

  const { patient, prescriptions = [], reports = [] } = data;
  const init = patient.full_name?.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase() || 'P';

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="visible" className={styles.page}>
      {/* Back */}
      <motion.button variants={itemVariants} className={styles.backBtn}
        onClick={() => navigate('/doctor/patients')}>
        <ArrowLeft size={14} /> Back to Patients
      </motion.button>

      {/* Patient Header */}
      <motion.div variants={itemVariants} className={styles.patientHeader}>
        <div className={styles.avatar}>{init}</div>
        <div className={styles.info}>
          <h2 className={styles.name}>{patient.full_name}</h2>
          <div className={styles.meta}>
            <span>@{patient.username}</span>
            {patient.phone && <span>· {patient.phone}</span>}
            {patient.email && <span>· {patient.email}</span>}
          </div>
        </div>
        <div className={styles.headerStats}>
          <div className={styles.hStat}><span className={styles.hStatNum}>{prescriptions.length}</span><span className={styles.hStatLabel}>Prescriptions</span></div>
          <div className={styles.hStat}><span className={styles.hStatNum}>{reports.length}</span><span className={styles.hStatLabel}>Reports</span></div>
        </div>
      </motion.div>

      {/* Tabs */}
      <motion.div variants={itemVariants} className={styles.tabs}>
        {TABS.map((t, i) => (
          <button key={t} className={`${styles.tab} ${tab === i ? styles.tabActive : ''}`} onClick={() => setTab(i)}>
            {i === 0 && <FileText size={14} />}
            {i === 1 && <FolderOpen size={14} />}
            {i === 2 && <MessageCircle size={14} />}
            {t}
          </button>
        ))}
      </motion.div>

      {/* Tab: Prescriptions */}
      {tab === 0 && (
        <motion.div variants={containerVariants} initial="hidden" animate="visible" className={styles.tabContent}>
          {prescriptions.length === 0 ? (
            <div className={styles.empty}><FileText size={32} className={styles.emptyIcon} /><p>No prescriptions yet.</p></div>
          ) : (
            prescriptions.map((rx) => (
              <motion.div key={rx.id} variants={itemVariants} className={styles.rxRow}
                onClick={() => navigate(`/doctor/prescription/${rx.unique_id}`)}>
                <div className={styles.rxIcon}><FileText size={16} /></div>
                <div className={styles.rxInfo}>
                  <span className={styles.rxId}>Prescription #{rx.id}</span>
                  {rx.medications?.length > 0 && (
                    <span className={styles.rxMeds}>{rx.medications.map((m) => m.name).slice(0, 3).join(', ')}</span>
                  )}
                  <span className={styles.rxDate}>{formatDateTime(rx.created_at)}</span>
                </div>
                <StatusBadge status={rx.status} />
              </motion.div>
            ))
          )}
        </motion.div>
      )}

      {/* Tab: Reports */}
      {tab === 1 && (
        <motion.div variants={containerVariants} initial="hidden" animate="visible" className={styles.tabContent}>
          {reports.length === 0 ? (
            <div className={styles.empty}><FolderOpen size={32} className={styles.emptyIcon} /><p>No reports uploaded yet.</p></div>
          ) : (
            reports.map((r) => (
              <motion.div key={r.id} variants={itemVariants} className={styles.reportRow}>
                <div className={styles.reportIcon}><FolderOpen size={16} /></div>
                <div className={styles.reportInfo}>
                  <span className={styles.reportTitle}>{r.title}</span>
                  {r.notes && <span className={styles.reportNotes}>{r.notes}</span>}
                  <span className={styles.reportMeta}>
                    {r.file_type?.toUpperCase()} · {r.file_size ? `${(r.file_size / 1024).toFixed(0)} KB` : ''} · {formatDateTime(r.created_at)}
                  </span>
                </div>
                <a href={reportsApi.fileUrl(r.id)} target="_blank" rel="noreferrer" className={styles.iconBtn}
                  onClick={(e) => e.stopPropagation()}>
                  <Download size={15} />
                </a>
              </motion.div>
            ))
          )}
        </motion.div>
      )}

      {/* Tab: Messages */}
      {tab === 2 && (
        <motion.div variants={itemVariants} className={styles.chatPanel}>
          <div className={styles.messageList}>
            {messages.length === 0 && (
              <div className={styles.empty}><MessageCircle size={32} className={styles.emptyIcon} /><p>No messages yet. Start the conversation.</p></div>
            )}
            {messages.map((m) => (
              <div key={m.id} className={`${styles.bubble} ${m.sender_id === me?.id ? styles.self : styles.peer}`}>
                <div className={styles.bubbleText}>{m.content}</div>
                <div className={styles.bubbleMeta}>{new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
              </div>
            ))}
          </div>
          <form className={styles.chatForm} onSubmit={sendMsg}>
            <input className={styles.chatInput} placeholder="Type a message…"
              value={chatText} onChange={(e) => setChatText(e.target.value)} />
            <button type="submit" className={styles.sendBtn} disabled={sendingMsg || !chatText.trim()}>
              Send
            </button>
          </form>
        </motion.div>
      )}
    </motion.div>
  );
}
