import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { motion, animate } from "framer-motion";
import { FileText, Stethoscope, MessageCircle, ArrowRight, Moon } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { usePrescriptions } from "../../hooks/usePrescriptions";
import { patientApi } from "../../utils/api";
import { StatusBadge } from "../common/StatusBadge";
import { formatDateTime } from "../../utils/formatters";
import { containerVariants, itemVariants } from "../../utils/motion";
import styles from "./PatientDashboard.module.css";

function AnimatedCounter({ to }) {
  const ref = useRef(null);
  useEffect(() => {
    const ctrl = animate(0, to, {
      duration: 1.2, ease: "easeOut",
      onUpdate: (v) => { if (ref.current) ref.current.textContent = Math.round(v); },
    });
    return () => ctrl.stop();
  }, [to]);
  return <span ref={ref}>0</span>;
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

export function PatientDashboard() {
  const { user } = useAuth();
  const { prescriptions, loading } = usePrescriptions();
  const [doctors, setDoctors] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    patientApi.listDoctors().then((d) => setDoctors(d.doctors || [])).catch(() => {});
  }, []);

  const unreadMsgs = doctors.reduce((s, d) => s + (d.unread_msgs || 0), 0);
  const latest = prescriptions[0] || null;

  const stats = [
    { label: "My Doctors",         value: doctors.length,       icon: Stethoscope,   color: "blue"   },
    { label: "Prescriptions",      value: prescriptions.length, icon: FileText,      color: "teal"   },
    { label: "Unread Messages",    value: unreadMsgs,           icon: MessageCircle, color: "amber"  },
  ];

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="visible" className={styles.page}>
      {/* Welcome */}
      <motion.div variants={itemVariants} className={styles.welcome}>
        <div>
          <div className={styles.tag}><Moon size={12} /> {getGreeting()}</div>
          <h2 className={styles.greeting}>{user?.full_name || user?.username}</h2>
          <p className={styles.sub}>Your health overview for today</p>
        </div>
        <div className={styles.welcomeActions}>
          <button className={styles.primaryBtn} onClick={() => navigate("/patient/prescriptions")}>
            <FileText size={14} /> My Prescriptions
          </button>
          <button className={styles.ghostBtn} onClick={() => navigate("/patient/messages")}>
            <MessageCircle size={14} /> Messages
            {unreadMsgs > 0 && <span className={styles.msgBadge}>{unreadMsgs}</span>}
          </button>
        </div>
      </motion.div>

      {/* Stats */}
      <motion.div variants={containerVariants} className={styles.statsGrid}>
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <motion.div key={s.label} variants={itemVariants} className={`${styles.statCard} ${styles["stat-" + s.color]}`}>
              <div className={styles.statTop}><div className={`${styles.statIcon} ${styles["icon-" + s.color]}`}><Icon size={18} /></div></div>
              <div className={styles.statNumber}><AnimatedCounter to={s.value} /></div>
              <div className={styles.statLabel}>{s.label}</div>
            </motion.div>
          );
        })}
      </motion.div>

      <div className={styles.twoCols}>
        {/* My Doctors */}
        <motion.div variants={itemVariants} className={styles.section}>
          <div className={styles.sectionHeader}>
            <h3 className={styles.sectionTitle}>My Doctors</h3>
            <button className={styles.linkBtn} onClick={() => navigate("/patient/doctors")}>View all <ArrowRight size={13} /></button>
          </div>
          {doctors.length === 0 ? (
            <div className={styles.empty}><Stethoscope size={28} className={styles.emptyIcon} /><p>Your doctor will link you to their profile.</p></div>
          ) : (
            <div className={styles.doctorList}>
              {doctors.slice(0, 4).map((d) => {
                const init = d.full_name?.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase() || "D";
                return (
                  <div key={d.id} className={styles.doctorRow} onClick={() => navigate("/patient/messages")}>
                    <div className={styles.docAvatar}>{init}</div>
                    <div className={styles.docInfo}>
                      <span className={styles.docName}>Dr. {d.full_name}</span>
                      <span className={styles.docSpec}>{d.specialty || "General Practice"}</span>
                    </div>
                    {d.unread_msgs > 0 && <div className={styles.unreadBadge}>{d.unread_msgs}</div>}
                    <ArrowRight size={13} className={styles.rowArrow} />
                  </div>
                );
              })}
            </div>
          )}
        </motion.div>

        {/* Latest Prescription */}
        <motion.div variants={itemVariants} className={styles.section}>
          <div className={styles.sectionHeader}>
            <h3 className={styles.sectionTitle}>Latest Prescription</h3>
            <button className={styles.linkBtn} onClick={() => navigate("/patient/prescriptions")}>View all <ArrowRight size={13} /></button>
          </div>
          {loading ? (
            <div className={styles.skeletonCard} />
          ) : !latest ? (
            <div className={styles.empty}><FileText size={28} className={styles.emptyIcon} /><p>No prescriptions yet.</p></div>
          ) : (
            <div className={styles.rxCard} onClick={() => navigate(`/patient/prescription/${latest.unique_id}`)}>
              <div className={styles.rxTop}>
                <span className={styles.rxId}>Prescription #{latest.id}</span>
                <StatusBadge status={latest.status} />
              </div>
              {latest.doctor_name && <div className={styles.rxDoctor}>Dr. {latest.doctor_name}</div>}
              {latest.medications?.length > 0 && (
                <div className={styles.rxMeds}>
                  {latest.medications.slice(0, 3).map((m) => (
                    <span key={m.id} className={styles.medBadge}>{m.name}</span>
                  ))}
                </div>
              )}
              {latest.urdu_text && (
                <div className={styles.urduPreview}>{latest.urdu_text.substring(0, 120)}…</div>
              )}
              <div className={styles.rxDate}>{formatDateTime(latest.created_at)}</div>
              <div className={styles.viewBtn}>View details <ArrowRight size={13} /></div>
            </div>
          )}
        </motion.div>
      </div>
    </motion.div>
  );
}