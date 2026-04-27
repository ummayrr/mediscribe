/**
 * MediScribe API client — JWT-authenticated, axios-based
 */
import axios from 'axios';

// Relative base — works with CRA dev proxy, Docker nginx, and direct backend
const BASE = '/api';

const http = axios.create({ baseURL: BASE, withCredentials: false });

// ─── Token storage ────────────────────────────────────────────────────────────
// Access token kept in memory (not localStorage — XSS protection)
let _accessToken = null;

export function setAccessToken(token)  { _accessToken = token; }
export function clearAccessToken()     { _accessToken = null; }
export function getAccessToken()       { return _accessToken; }

// ─── Request interceptor: attach Bearer token ────────────────────────────────
http.interceptors.request.use((config) => {
  if (_accessToken) {
    config.headers['Authorization'] = `Bearer ${_accessToken}`;
  }
  return config;
});

// ─── Response interceptor: auto-refresh on 401 ───────────────────────────────
let _refreshing = false;
let _refreshQueue = [];

http.interceptors.response.use(
  (res) => res,
  async (err) => {
    const original = err.config;
    if (err.response?.status === 401 && !original._retry) {
      original._retry = true;
      const refreshToken = localStorage.getItem('ms_refresh_token');
      if (!refreshToken) {
        // Force logout — subscriber pattern handled by AuthContext
        window.dispatchEvent(new Event('auth:logout'));
        return Promise.reject(err);
      }
      if (_refreshing) {
        return new Promise((resolve, reject) => {
          _refreshQueue.push({ resolve, reject });
        }).then((token) => {
          original.headers['Authorization'] = `Bearer ${token}`;
          return http(original);
        });
      }
      _refreshing = true;
      try {
        const { data } = await axios.post(`${BASE}/auth/refresh`, null, {
          headers: { Authorization: `Bearer ${refreshToken}` },
        });
        setAccessToken(data.access_token);
        _refreshQueue.forEach((q) => q.resolve(data.access_token));
        _refreshQueue = [];
        original.headers['Authorization'] = `Bearer ${data.access_token}`;
        return http(original);
      } catch (refreshErr) {
        _refreshQueue.forEach((q) => q.reject(refreshErr));
        _refreshQueue = [];
        window.dispatchEvent(new Event('auth:logout'));
        return Promise.reject(refreshErr);
      } finally {
        _refreshing = false;
      }
    }
    return Promise.reject(err);
  }
);

// ─── Helpers ──────────────────────────────────────────────────────────────────
const unwrap = (res) => res.data;
const err    = (e)   => { throw new Error(e.response?.data?.error || e.message || 'Request failed'); };

// ─── Auth ─────────────────────────────────────────────────────────────────────
export const authApi = {
  register:       (data)    => http.post('/auth/register', data).then(unwrap).catch(err),
  login:          (data)    => http.post('/auth/login',    data).then(unwrap).catch(err),
  logout:         ()        => http.post('/auth/logout').then(unwrap).catch(() => {}),
  me:             ()        => http.get('/auth/me').then(unwrap).catch(err),
  changePassword: (payload) => http.post('/auth/change-password', payload).then(unwrap).catch(err),
};

// ─── Doctor → Patient ─────────────────────────────────────────────────────────
export const doctorApi = {
  registerPatient: (data)      => http.post('/doctor/patients',        data).then(unwrap).catch(err),
  linkPatient:     (data)      => http.post('/doctor/patients/link',   data).then(unwrap).catch(err),
  listPatients:    ()          => http.get('/doctor/patients').then(unwrap).catch(err),
  getPatient:      (patientId) => http.get(`/doctor/patients/${patientId}`).then(unwrap).catch(err),
};

// ─── Patient ──────────────────────────────────────────────────────────────────
export const patientApi = {
  listDoctors: () => http.get('/patient/doctors').then(unwrap).catch(err),
};

// ─── Prescriptions ────────────────────────────────────────────────────────────
export const prescriptionApi = {
  /**
   * Upload a prescription image and poll until processing completes.
   * @param {File}     file          - Image file to upload
   * @param {number|null} patientId  - Optional patient id (doctors only)
   * @param {function} onProgress    - Called on every successful poll with the
   *                                   partial prescription object so the UI can
   *                                   show live progress_step, medications, urdu_text
   */
  upload: async (file, patientId, onProgress) => {
    // POST immediately — backend returns 202 with status='pending'
    const form = new FormData();
    form.append('file', file);
    if (patientId) form.append('patient_id', patientId);
    const res = await http.post('/upload', form).catch(err);
    const rx = res.data.prescription;

    if (rx.status === 'processed') return rx;   // unlikely but handle it

    // Poll every 3 s; resolve as soon as status === 'processed'
    const POLL_INTERVAL = 3000;
    const MAX_WAIT_MS   = 10 * 60 * 1000; // 10 min hard cap
    let elapsed = 0;
    onProgress?.(rx);   // emit initial pending state

    while (elapsed < MAX_WAIT_MS) {
      await new Promise((r) => setTimeout(r, POLL_INTERVAL));
      elapsed += POLL_INTERVAL;

      let updated;
      try {
        const poll = await http.get(`/prescriptions/${rx.unique_id}`);
        updated = poll.data.prescription;
      } catch (_) {
        continue;
      }

      // Emit interim state so UI can show medicines/urdu as they arrive
      onProgress?.(updated);

      if (updated.status === 'processed') return updated;
      if (updated.status === 'error') {
        throw new Error(updated.error_message || 'Processing failed on server');
      }
    }
    throw new Error('Processing timed out — check back in Prescriptions list');
  },
  list:   ()   => http.get('/prescriptions').then(unwrap).catch(err),
  get:    (id) => http.get(`/prescriptions/${id}`).then(unwrap).catch(err),
  delete: (id) => http.delete(`/prescriptions/${id}`).then(unwrap).catch(err),
};

// ─── Reports ──────────────────────────────────────────────────────────────────
export const reportsApi = {
  upload: (file, title, doctorId, notes) => {
    const form = new FormData();
    form.append('file', file);
    form.append('title', title || file.name);
    if (doctorId) form.append('doctor_id', doctorId);
    if (notes)    form.append('notes', notes);
    return http.post('/reports', form).then(unwrap).catch(err);
  },
  list:     ()   => http.get('/reports').then(unwrap).catch(err),
  fileUrl:  (id) => `${BASE}/reports/${id}/file`,
  delete:   (id) => http.delete(`/reports/${id}`).then(unwrap).catch(err),
};

// ─── Chat ─────────────────────────────────────────────────────────────────────
export const chatApi = {
  getMessages:     (peerId) => http.get(`/chat/${peerId}`).then(unwrap).catch(err),
  sendMessage:     (peerId, content) => http.post(`/chat/${peerId}`, { content }).then(unwrap).catch(err),
  getConversations: ()      => http.get('/chat/conversations').then(unwrap).catch(err),
};

// ─── URL helpers ──────────────────────────────────────────────────────────────
export const audioUrl = (path) => `${BASE}/audio/${path}`;
export const imageUrl = (path) => `${BASE}/image/${path}`;

// Legacy default export for compatibility
export const api = {
  uploadPrescription: (file, onProgress) => prescriptionApi.upload(file, null, onProgress),
  getPrescriptions:   () => prescriptionApi.list().then((d) => d.prescriptions || []),
  getPrescription:    (id) => prescriptionApi.get(id),
  deletePrescription: (id) => prescriptionApi.delete(id),
  audioUrl,
  imageUrl,
};

export default api;

