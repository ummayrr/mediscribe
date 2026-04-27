import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Stethoscope, ArrowRight, ArrowLeft, Lock, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import styles from './LoginPage.module.css';

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPw,   setShowPw]   = useState(false);
  const [error,    setError]    = useState('');
  const [busy,     setBusy]     = useState(false);
  const { login } = useAuth();
  const navigate  = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password) return;
    setBusy(true); setError('');
    try {
      const user = await login(username.trim(), password);
      navigate(`/${user.role}`, { replace: true });
    } catch (e) {
      setError(e.message || 'Invalid username or password');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={styles.page}>
      <aside className={styles.left}>
        <Link to="/" className={styles.brand}>
          <span className={styles.brandMark}><Stethoscope size={18} strokeWidth={2.2} /></span>
          MediScribe<span className={styles.brandUrdu}>اردو</span>
        </Link>
        <div className={styles.editorial}>
          <div className={styles.tag}>Welcome back</div>
          <h2>Healthcare<br />that <em>understands</em><br />you.</h2>
          <p>Join 500+ verified doctors and 10,000+ patients on the platform built for modern care — clear, secure, and in your language.</p>
        </div>
        <div className={styles.quote}>
          <q>Finally, a healthcare product that feels designed for real people. The Urdu translation alone is worth it.</q>
          <div className={styles.who}>— DR. IMRAN QURESHI · CARDIOLOGY, KARACHI</div>
        </div>
      </aside>

      <main className={styles.right}>
        <motion.div
          className={styles.formCard}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        >
          <Link to="/" className={styles.back}><ArrowLeft size={14} /> Back to home</Link>

          <h1 className={styles.title}>Sign in to <em>MediScribe</em></h1>
          <p className={styles.subtitle}>
            New here? <Link to="/register" className={styles.inlineLink}>Create an account</Link>
          </p>

          <form className={styles.form} onSubmit={handleLogin}>
            <div className={styles.field}>
              <label className={styles.label} htmlFor="username">Username</label>
              <input
                id="username"
                className={styles.input}
                type="text"
                placeholder="your.username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                maxLength={80}
              />
            </div>

            <div className={styles.field}>
              <label className={styles.label} htmlFor="password">Password</label>
              <div className={styles.passwordWrap}>
                <input
                  id="password"
                  className={styles.input}
                  type={showPw ? 'text' : 'password'}
                  placeholder="••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                />
                <button type="button" className={styles.eyeBtn} onClick={() => setShowPw((v) => !v)}>
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {error && <div className={styles.errorMsg}>{error}</div>}

            <button
              type="submit"
              className={styles.submit}
              disabled={busy || !username.trim() || !password}
            >
              {busy ? 'Signing in…' : 'Sign in'} {!busy && <ArrowRight size={14} />}
            </button>
          </form>

          <div className={styles.hint}>
            <Lock size={12} className={styles.lock} />
            HIPAA-grade encryption · Your data never leaves the platform
          </div>
        </motion.div>
      </main>
    </div>
  );
}