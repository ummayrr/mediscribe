import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Lock, Eye, EyeOff, Check, ShieldCheck } from 'lucide-react';
import { authApi } from '../../utils/api';
import { useAuth } from '../../hooks/useAuth';
import styles from './ForceChangePassword.module.css';

export function ForceChangePassword() {
  const { user, updateUser } = useAuth();
  const [form, setForm]     = useState({ password: '', confirm: '' });
  const [show, setShow]     = useState(false);
  const [error, setError]   = useState('');
  const [busy, setBusy]     = useState(false);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const checks = [
    { ok: form.password.length >= 8,  label: 'At least 8 characters' },
    { ok: /[A-Z]/.test(form.password), label: 'One uppercase letter' },
    { ok: /[0-9]/.test(form.password), label: 'One number' },
  ];
  const allChecks = checks.every((c) => c.ok);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!allChecks) { setError('Password does not meet requirements'); return; }
    if (form.password !== form.confirm) { setError('Passwords do not match'); return; }
    setBusy(true); setError('');
    try {
      const data = await authApi.changePassword({ new_password: form.password });
      updateUser(data.user);
    } catch (err) {
      setError(err.message || 'Failed to change password');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={styles.overlay}>
      <motion.div
        className={styles.card}
        initial={{ opacity: 0, scale: 0.96, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      >
        <div className={styles.iconWrap}>
          <ShieldCheck size={28} strokeWidth={1.8} />
        </div>

        <h2 className={styles.title}>Set your password</h2>
        <p className={styles.subtitle}>
          Welcome, <strong>{user?.full_name}</strong>. Your account was created by a doctor
          with a temporary password. Choose a new password to continue.
        </p>

        <form className={styles.form} onSubmit={handleSubmit}>
          <div className={styles.field}>
            <label className={styles.label}>New password</label>
            <div className={styles.pwWrap}>
              <input
                className={styles.input}
                type={show ? 'text' : 'password'}
                value={form.password}
                onChange={set('password')}
                placeholder="••••••••••"
                required
                autoComplete="new-password"
                autoFocus
              />
              <button type="button" className={styles.eyeBtn} onClick={() => setShow((v) => !v)}>
                {show ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          <div className={styles.field}>
            <label className={styles.label}>Confirm password</label>
            <input
              className={styles.input}
              type={show ? 'text' : 'password'}
              value={form.confirm}
              onChange={set('confirm')}
              placeholder="••••••••••"
              required
              autoComplete="new-password"
            />
          </div>

          {form.password && (
            <div className={styles.checks}>
              {checks.map((c) => (
                <span key={c.label} className={`${styles.check} ${c.ok ? styles.checkOk : ''}`}>
                  <Check size={11} /> {c.label}
                </span>
              ))}
            </div>
          )}

          {error && <div className={styles.errorMsg}>{error}</div>}

          <button
            type="submit"
            className={styles.submit}
            disabled={busy || !form.password || !form.confirm}
          >
            <Lock size={14} />
            {busy ? 'Saving…' : 'Set password & continue'}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
