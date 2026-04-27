import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, animate } from "framer-motion";
import { Upload, FileText, Users, MessageCircle, ArrowRight, Sun } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { usePrescriptions } from "../../hooks/usePrescriptions";
import { doctorApi } from "../../utils/api";
import { StatusBadge } from "../common/StatusBadge";
import { formatDateTime } from "../../utils/formatters";
import { containerVariants, itemVariants } from "../../utils/motion";
import styles from "./DoctorDashboard.module.css";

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

export function DoctorDashboard() {
  const { user } = useAuth();
  const { prescriptions, loading } = usePrescriptions();
  const [patients, setPatients] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    doctorApi.listPatients().then((d) => setPatients(d.patients || [])).catch(() => {});
  }, []);

  const today = new Date().toDateString();
  const totalRx    = prescriptions.length;
  const todayRx    = prescriptions.filter((p) => new Date(p.created_at).toDateString() === today).length;
  const totalPts   = patients.length;
  const unreadMsgs = patients.reduce((s, p) => s + (p.unread_msgs || 0), 0);

  const stats = [
    { label: "Total Patients",        value: totalPts,   icon: Users,          color: "blue"   },
    { label: "Prescriptions Today",   value: todayRx,    icon: Upload,         color: "teal"   },
    { label: "Total Prescriptions",   value: totalRx,    icon: FileText,       color: "violet" },
    { label: "Unread Messages",       value: unreadMsgs, icon: MessageCircle,  color: "amber"  },
  ];

  const recent = [...prescriptions].slice(0, 5);

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="visible" className={styles.page}>
      {/* Welcome */}
      <motion.div variants={itemVariants} className={styles.welcome}>
        <div>
          <div className={styles.tag}><Sun size={12} /> {getGreeting()}</div>
          <h2 className={styles.greeting}>Dr. {user?.full_name || user?.username}</h2>
          <p className={styles.subGreeting}>
            {user?.specialty ? user.specialty + " · " : ""}Here is your overview for today
          </p>
        </div>
        <div className={styles.welcomeActions}>
          <button className={styles.primaryBtn} onClick={() => navigate("/doctor/upload")}>
            <Upload size={15} /> Upload Prescription
          </button>
          <button className={styles.ghostBtn} onClick={() => navigate("/doctor/patients")}>
            <Users size={15} /> Register Patient
          </button>
        </div>
      </motion.div>

      {/* Stats */}
      <motion.div variants={containerVariants} className={styles.statsGrid}>
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <motion.div key={s.label} variants={itemVariants} className={`${styles.statCard} ${styles["stat-" + s.color]}`}>
              <div className={styles.statTop}>
                <div className={`${styles.statIcon} ${styles["icon-" + s.color]}`}><Icon size={18} /></div>
              </div>
              <div className={styles.statNumber}><AnimatedCounter to={s.value} /></div>
              <div className={styles.statLabel}>{s.label}</div>
            </motion.div>
          );
        })}
      </motion.div>

      <div className={styles.twoCols}>
        {/* Recent Patients */}
        <motion.div variants={itemVariants} className={styles.section}>
          <div className={styles.sectionHeader}>
            <h3 className={styles.sectionTitle}>Recent Patients</h3>
            <button className={styles.linkBtn} onClick={() => navigate("/doctor/patients")}>
              View all <ArrowRight size={13} />
            </button>
          </div>
          {patients.length === 0 ? (
            <div className={styles.empty}>
              <Users size={32} className={styles.emptyIcon} />
              <p>No patients yet. Register your first patient.</p>
              <button className={styles.primaryBtn} onClick={() => navigate("/doctor/patients")}>
                <Users size={14} /> Register Patient
              </button>
            </div>
          ) : (
            <div className={styles.patientList}>
              {patients.slice(0, 5).map((p) => {
                const init = p.full_name?.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase() || "P";
                return (
                  <div key={p.id} className={styles.patientRow}
                    onClick={() => navigate(`/doctor/patients/${p.id}`)}>
                    <div className={styles.patientAvatar}>{init}</div>
                    <div className={styles.patientInfo}>
                      <span className={styles.patientName}>{p.full_name}</span>
                      <span className={styles.patientMeta}>{p.rx_count} prescription{p.rx_count !== 1 ? "s" : ""}</span>
                    </div>
                    {p.unread_msgs > 0 && <div className={styles.unreadBadge}>{p.unread_msgs}</div>}
                    <ArrowRight size={14} className={styles.rowArrow} />
                  </div>
                );
              })}
            </div>
          )}
        </motion.div>

        {/* Recent Prescriptions */}
        <motion.div variants={itemVariants} className={styles.section}>
          <div className={styles.sectionHeader}>
            <h3 className={styles.sectionTitle}>Recent Prescriptions</h3>
            <button className={styles.linkBtn} onClick={() => navigate("/doctor/prescriptions")}>
              View all <ArrowRight size={13} />
            </button>
          </div>
          {loading ? (
            <div className={styles.skeletonList}>{[1,2,3].map((n) => <div key={n} className={styles.skeletonRow} />)}</div>
          ) : recent.length === 0 ? (
            <div className={styles.empty}>
              <FileText size={32} className={styles.emptyIcon} />
              <p>No prescriptions yet.</p>
            </div>
          ) : (
            <div className={styles.recentList}>
              {recent.map((rx) => (
                <div key={rx.id} className={styles.recentRow}
                  onClick={() => navigate(`/doctor/prescription/${rx.unique_id}`)}>
                  <div className={styles.recentLeft}>
                    <div className={styles.thumbPlaceholder}><FileText size={15} /></div>
                    <div>
                      <div className={styles.rxId}>
                        {rx.patient_name ? `For ${rx.patient_name}` : `Rx #${rx.id}`}
                      </div>
                      <div className={styles.rxDate}>{formatDateTime(rx.created_at)}</div>
                    </div>
                  </div>
                  <StatusBadge status={rx.status} />
                </div>
              ))}
            </div>
          )}
        </motion.div>
      </div>
    </motion.div>
  );
}