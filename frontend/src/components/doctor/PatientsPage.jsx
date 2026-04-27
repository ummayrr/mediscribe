import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Users, Plus, Search, ArrowRight, Copy, Check,
  UserPlus, X, FileText, MessageCircle,
} from 'lucide-react';
import { doctorApi } from '../../utils/api';
import { containerVariants, itemVariants } from '../../utils/motion';
import styles from './PatientsPage.module.css';

function RegisterModal({ onClose, onRegistered }) {
  const [createNew, setCreateNew] = useState(true);
  const [form, setForm] = useState({ full_name: '', username: '', phone: '', email: '' });
  const [linkUsername, setLinkUsername] = useState('');
  const [result, setResult] = useState(null);
  const [linked, setLinked] = useState(null); // for link-existing success
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      if (createNew) {
        if (!form.full_name || !form.username) { setError('Full name and username are required'); setBusy(false); return; }
        const data = await doctorApi.registerPatient(form);
        setResult(data);
        onRegistered?.(data.patient);
      } else {
        if (!linkUsername.trim()) { setError('Username is required'); setBusy(false); return; }
        const data = await doctorApi.linkPatient({ username: linkUsername.trim() });
        setLinked(data.patient);
        onRegistered?.(data.patient);
      }
    } catch (e) {
      setError(e.message || 'Operation failed');
    } finally {
      setBusy(false);
    }
  };

  const copyPw = () => {
    navigator.clipboard.writeText(result.temp_password);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className={styles.overlay} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <motion.div className={styles.modal}
        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <div className={styles.modalHeader}>
          <div>
            <div className={styles.modalTag}>Patients</div>
            <h2 className={styles.modalTitle}>Add Patient</h2>
          </div>
          <button className={styles.closeBtn} onClick={onClose}><X size={18} /></button>
        </div>

        {/* Success: new account created */}
        {result ? (
          <div className={styles.successPanel}>
            <div className={styles.successIcon}><Check size={24} /></div>
            <h3>Patient registered successfully!</h3>
            <p>Share these credentials with <strong>{result.patient.full_name}</strong> to log in. The password is shown only once.</p>
            <div className={styles.credBox}>
              <div className={styles.credRow}>
                <span className={styles.credLabel}>Username</span>
                <span className={styles.credVal}>{result.patient.username}</span>
              </div>
              <div className={styles.credRow}>
                <span className={styles.credLabel}>Password</span>
                <span className={styles.credVal}>{result.temp_password}</span>
                <button className={styles.copyBtn} onClick={copyPw}>
                  {copied ? <Check size={13} /> : <Copy size={13} />}
                  {copied ? 'Copied!' : 'Copy'}
                </button>
              </div>
            </div>
            <button className={styles.primaryBtn} onClick={onClose}>Done</button>
          </div>
        ) : linked ? (
          /* Success: existing patient linked */
          <div className={styles.successPanel}>
            <div className={styles.successIcon}><Check size={24} /></div>
            <h3>Patient linked successfully!</h3>
            <p><strong>{linked.full_name}</strong> (@{linked.username}) has been added to your patient list.</p>
            <button className={styles.primaryBtn} onClick={onClose}>Done</button>
          </div>
        ) : (
          <form className={styles.modalForm} onSubmit={handleSubmit}>
            {/* Mode toggle */}
            <div className={styles.modeToggle}>
              <label className={styles.modeLabel}>
                <input
                  type="checkbox"
                  className={styles.modeCheckbox}
                  checked={createNew}
                  onChange={(e) => { setCreateNew(e.target.checked); setError(''); }}
                />
                <span className={styles.modeText}>
                  {createNew ? 'Create a new patient account' : 'Link an existing patient account'}
                </span>
              </label>
              <p className={styles.modeHint}>
                {createNew
                  ? 'A new account will be created and temporary credentials generated.'
                  : 'The patient must already have a MediScribe account. Enter their username to link them.'}
              </p>
            </div>

            {createNew ? (
              <>
                <div className={styles.fieldRow}>
                  <div className={styles.field}>
                    <label className={styles.label}>Full name *</label>
                    <input className={styles.input} value={form.full_name} onChange={set('full_name')}
                      placeholder="Patient full name" required maxLength={150} />
                  </div>
                  <div className={styles.field}>
                    <label className={styles.label}>Username *</label>
                    <input className={styles.input} value={form.username} onChange={set('username')}
                      placeholder="patient.username" required maxLength={80} />
                  </div>
                </div>
                <div className={styles.fieldRow}>
                  <div className={styles.field}>
                    <label className={styles.label}>Phone</label>
                    <input className={styles.input} type="tel" value={form.phone} onChange={set('phone')}
                      placeholder="+92 300 0000000" maxLength={30} />
                  </div>
                  <div className={styles.field}>
                    <label className={styles.label}>Email</label>
                    <input className={styles.input} type="email" value={form.email} onChange={set('email')}
                      placeholder="patient@email.com" maxLength={150} />
                  </div>
                </div>
              </>
            ) : (
              <div className={styles.field}>
                <label className={styles.label}>Patient username *</label>
                <input className={styles.input} value={linkUsername}
                  onChange={(e) => setLinkUsername(e.target.value)}
                  placeholder="Enter the patient's exact username" maxLength={80} required />
              </div>
            )}

            {error && <div className={styles.errorMsg}>{error}</div>}
            <div className={styles.modalActions}>
              <button type="button" className={styles.ghostBtn} onClick={onClose}>Cancel</button>
              <button type="submit" className={styles.primaryBtn} disabled={busy}>
                <UserPlus size={14} />
                {busy ? 'Processing…' : createNew ? 'Register Patient' : 'Link Patient'}
              </button>
            </div>
          </form>
        )}
      </motion.div>
    </div>
  );
}

export function PatientsPage() {
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const navigate = useNavigate();

  const load = useCallback(() => {
    setLoading(true);
    doctorApi.listPatients()
      .then((d) => setPatients(d.patients || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = patients.filter((p) =>
    p.full_name?.toLowerCase().includes(search.toLowerCase()) ||
    p.username?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="visible" className={styles.page}>
      <motion.div variants={itemVariants} className={styles.header}>
        <div>
          <div className={styles.tag}><Users size={11} /> Patients</div>
          <h2 className={styles.title}>Your Patients</h2>
          <p className={styles.subtitle}>{patients.length} patient{patients.length !== 1 ? 's' : ''} registered</p>
        </div>
        <button className={styles.primaryBtn} onClick={() => setShowModal(true)}>
          <Plus size={15} /> Register Patient
        </button>
      </motion.div>

      <motion.div variants={itemVariants} className={styles.toolbar}>
        <div className={styles.searchWrap}>
          <Search size={15} className={styles.searchIcon} />
          <input className={styles.search} placeholder="Search patients by name or username…"
            value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </motion.div>

      {loading ? (
        <div className={styles.grid}>
          {[1,2,3,4,5,6].map((n) => <div key={n} className={styles.skeletonCard} />)}
        </div>
      ) : filtered.length === 0 ? (
        <motion.div variants={itemVariants} className={styles.empty}>
          <Users size={40} className={styles.emptyIcon} />
          {search ? (
            <p>No patients match <strong>"{search}"</strong></p>
          ) : (
            <>
              <p>No patients yet. Register your first patient to get started.</p>
              <button className={styles.primaryBtn} onClick={() => setShowModal(true)}>
                <UserPlus size={14} /> Register First Patient
              </button>
            </>
          )}
        </motion.div>
      ) : (
        <motion.div variants={containerVariants} className={styles.grid}>
          {filtered.map((p) => {
            const init = p.full_name?.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase() || 'P';
            return (
              <motion.div key={p.id} variants={itemVariants} className={styles.patientCard}
                onClick={() => navigate(`/doctor/patients/${p.id}`)}>
                <div className={styles.cardTop}>
                  <div className={styles.avatar}>{init}</div>
                  <div className={styles.info}>
                    <span className={styles.name}>{p.full_name}</span>
                    <span className={styles.username}>@{p.username}</span>
                  </div>
                  {p.unread_msgs > 0 && <div className={styles.unreadBadge}>{p.unread_msgs}</div>}
                </div>
                <div className={styles.cardStats}>
                  <div className={styles.stat}>
                    <FileText size={13} />
                    <span>{p.rx_count} Rx</span>
                  </div>
                  {p.phone && <div className={styles.stat}><span>{p.phone}</span></div>}
                  {p.unread_msgs > 0 && (
                    <div className={styles.stat}>
                      <MessageCircle size={13} />
                      <span>{p.unread_msgs} unread</span>
                    </div>
                  )}
                </div>
                {p.last_visit && (
                  <div className={styles.lastVisit}>Last visit: {new Date(p.last_visit).toLocaleDateString()}</div>
                )}
                <div className={styles.viewBtn}>View profile <ArrowRight size={13} /></div>
              </motion.div>
            );
          })}
        </motion.div>
      )}

      {showModal && (
        <RegisterModal
          onClose={() => setShowModal(false)}
          onRegistered={(patient) => {
            setPatients((prev) => [{ ...patient, rx_count: 0, unread_msgs: 0 }, ...prev]);
          }}
        />
      )}
    </motion.div>
  );
}
