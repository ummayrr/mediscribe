import React, { useRef, useState, useEffect } from 'react';
import { Play, Pause, Download, Volume2 } from 'lucide-react';
import styles from './AudioPlayer.module.css';
import { api } from '../../utils/api';

export function AudioPlayer({ audioPath, label }) {
  const audioRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);

  const src = api.audioUrl(audioPath);

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    const onTimeUpdate = () => setProgress((el.currentTime / el.duration) * 100 || 0);
    const onLoadedMeta  = () => setDuration(el.duration);
    const onEnded       = () => setPlaying(false);
    el.addEventListener('timeupdate', onTimeUpdate);
    el.addEventListener('loadedmetadata', onLoadedMeta);
    el.addEventListener('ended', onEnded);
    return () => {
      el.removeEventListener('timeupdate', onTimeUpdate);
      el.removeEventListener('loadedmetadata', onLoadedMeta);
      el.removeEventListener('ended', onEnded);
    };
  }, []);

  const toggle = () => {
    const el = audioRef.current;
    if (!el) return;
    if (playing) { el.pause(); setPlaying(false); }
    else         { el.play();  setPlaying(true);  }
  };

  const seek = (e) => {
    const el = audioRef.current;
    if (!el || !el.duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const pct  = (e.clientX - rect.left) / rect.width;
    el.currentTime = pct * el.duration;
  };

  const download = () => {
    const link = document.createElement('a');
    link.href = src;
    link.download = label ? `${label}.mp3` : 'prescription_audio.mp3';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const fmt = (s) => {
    if (!s || isNaN(s)) return '0:00';
    const m = Math.floor(s / 60), sec = Math.floor(s % 60);
    return `${m}:${sec.toString().padStart(2, '0')}`;
  };

  return (
    <div className={styles.player}>
      <audio ref={audioRef} src={src} preload="metadata" />
      <button className={styles.playBtn} onClick={toggle} aria-label={playing ? 'Pause' : 'Play'}>
        {playing ? <Pause size={18} /> : <Play size={18} />}
      </button>
      <div className={styles.info}>
        {label && <span className={styles.label}>{label}</span>}
        <div className={styles.progressBar} onClick={seek}>
          <div className={styles.progressFill} style={{ width: `${progress}%` }} />
        </div>
        <span className={styles.time}>{fmt(audioRef.current?.currentTime)} / {fmt(duration)}</span>
      </div>
      <Volume2 size={14} className={styles.volIcon} />
      <button className={styles.dlBtn} onClick={download} title="Download audio">
        <Download size={14} />
      </button>
    </div>
  );
}
