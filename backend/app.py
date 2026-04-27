"""
MediScribe Backend API v2
JWT authentication, multi-user, chat, reports
"""

import os
import uuid
import secrets
import string
from datetime import datetime, timezone

from flask import Flask, request, jsonify, send_file, send_from_directory
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from flask_jwt_extended import (
    JWTManager, create_access_token, create_refresh_token,
    jwt_required, get_jwt_identity, get_jwt,
)
from flask_socketio import SocketIO, join_room, emit
from werkzeug.utils import secure_filename
from werkzeug.security import generate_password_hash, check_password_hash
from dotenv import load_dotenv

load_dotenv()

from NLP_proj import ManagerAgent

# â”€â”€â”€ App setup â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
app = Flask(__name__, static_folder='static', static_url_path='/')
CORS(app, supports_credentials=True, origins="*")

app.config['SECRET_KEY']                  = os.getenv('SECRET_KEY', 'change-me-in-production')
app.config['JWT_SECRET_KEY']              = os.getenv('JWT_SECRET_KEY', 'jwt-change-me')
app.config['JWT_ACCESS_TOKEN_EXPIRES']    = False   # long-lived for demo; use timedelta in prod
app.config['JWT_BLACKLIST_ENABLED']       = True
app.config['JWT_BLACKLIST_TOKEN_CHECKS']  = ['access', 'refresh']

DB_USER     = os.getenv('DB_USER', 'root')
DB_PASSWORD = os.getenv('DB_PASSWORD', '')
DB_HOST     = os.getenv('DB_HOST', 'localhost')
DB_PORT     = os.getenv('DB_PORT', '3306')
DB_NAME     = os.getenv('DB_NAME', 'mediscribe_db')

app.config['SQLALCHEMY_DATABASE_URI'] = (
    f"mysql+pymysql://{DB_USER}:{DB_PASSWORD}@{DB_HOST}:{DB_PORT}/{DB_NAME}"
)
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

BASE_DIR     = os.path.dirname(__file__)
UPLOAD_DIR   = os.path.join(BASE_DIR, 'uploads')
AUDIO_DIR    = os.path.join(BASE_DIR, 'audio_outputs')
REPORTS_DIR  = os.path.join(BASE_DIR, 'reports')

app.config['MAX_CONTENT_LENGTH'] = 50 * 1024 * 1024   # 50 MB
ALLOWED_IMAGE_EXT   = {'png','jpg','jpeg','webp','gif','bmp','tiff'}
ALLOWED_REPORT_EXT  = {'pdf','doc','docx','png','jpg','jpeg','webp'}

for d in [UPLOAD_DIR, AUDIO_DIR, REPORTS_DIR]:
    os.makedirs(d, exist_ok=True)

db      = SQLAlchemy(app)
jwt     = JWTManager(app)
socketio = SocketIO(app, cors_allowed_origins="*", async_mode='eventlet')

# In-memory token blacklist (replace with Redis in production)
_blacklisted_jti: set = set()

@jwt.token_in_blocklist_loader
def check_if_token_revoked(jwt_header, jwt_payload):
    return jwt_payload['jti'] in _blacklisted_jti


# â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
# MODELS
# â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•

class User(db.Model):
    __tablename__ = 'users'
    id            = db.Column(db.Integer, primary_key=True)
    username      = db.Column(db.String(80),  unique=True, nullable=False)
    password_hash = db.Column(db.String(255), nullable=False)
    full_name     = db.Column(db.String(150), nullable=False)
    role          = db.Column(db.String(20),  nullable=False)   # 'doctor' | 'patient'
    email         = db.Column(db.String(150), unique=True, nullable=True)
    phone         = db.Column(db.String(30),  nullable=True)
    specialty     = db.Column(db.String(100), nullable=True)
    bio                    = db.Column(db.Text,        nullable=True)
    created_at             = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    is_active              = db.Column(db.Boolean, default=True)
    force_password_change  = db.Column(db.Boolean, default=False)

    def set_password(self, pw: str):
        self.password_hash = generate_password_hash(pw)

    def check_password(self, pw: str) -> bool:
        return check_password_hash(self.password_hash, pw)

    def to_dict(self):
        return {
            'id':                    self.id,
            'username':              self.username,
            'full_name':             self.full_name,
            'role':                  self.role,
            'email':                 self.email,
            'phone':                 self.phone,
            'specialty':             self.specialty,
            'bio':                   self.bio,
            'force_password_change': self.force_password_change,
        }


class DoctorPatient(db.Model):
    __tablename__ = 'doctor_patient'
    id            = db.Column(db.Integer, primary_key=True)
    doctor_id     = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    patient_id    = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    registered_by = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    created_at    = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    __table_args__ = (db.UniqueConstraint('doctor_id', 'patient_id'),)


class Prescription(db.Model):
    __tablename__ = 'prescription'
    id            = db.Column(db.Integer, primary_key=True)
    unique_id     = db.Column(db.String(36), unique=True, nullable=False, default=lambda: str(uuid.uuid4()))
    doctor_id     = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True)
    patient_id    = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True)
    image_path    = db.Column(db.String(255), nullable=False)
    raw_text      = db.Column(db.Text, nullable=True)
    urdu_text     = db.Column(db.Text, nullable=True)
    audio_path    = db.Column(db.String(255), nullable=True)
    status        = db.Column(db.String(20), default='pending')
    error_message = db.Column(db.Text, nullable=True)
    progress_step = db.Column(db.Integer, default=0)  # 0=pending,1=ocr,2=meds,3=urdu,4=tts,5=done
    created_at    = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    medications   = db.relationship('Medication', backref='prescription', lazy=True,
                                    cascade='all, delete-orphan')
    doctor        = db.relationship('User', foreign_keys=[doctor_id])
    patient       = db.relationship('User', foreign_keys=[patient_id])

    def to_dict(self):
        return {
            'id':            self.id,
            'unique_id':     self.unique_id,
            'doctor_id':     self.doctor_id,
            'patient_id':    self.patient_id,
            'doctor_name':   self.doctor.full_name  if self.doctor  else None,
            'patient_name':  self.patient.full_name if self.patient else None,
            'image_path':    self.image_path,
            'raw_text':      self.raw_text,
            'urdu_text':     self.urdu_text,
            'audio_path':    self.audio_path,
            'status':        self.status,
            'error_message': self.error_message,
            'progress_step': self.progress_step or 0,
            'created_at':    self.created_at.isoformat(),
            'medications':   [m.to_dict() for m in self.medications],
        }


class Medication(db.Model):
    __tablename__   = 'medication'
    id              = db.Column(db.Integer, primary_key=True)
    prescription_id = db.Column(db.Integer, db.ForeignKey('prescription.id'), nullable=False)
    name            = db.Column(db.String(200), nullable=False)
    dose            = db.Column(db.String(100), nullable=True)
    schedule        = db.Column(db.String(200), nullable=True)
    confidence      = db.Column(db.String(20),  nullable=True)

    def to_dict(self):
        return {'id': self.id, 'name': self.name, 'dose': self.dose,
                'schedule': self.schedule, 'confidence': self.confidence}


class Message(db.Model):
    __tablename__ = 'messages'
    id          = db.Column(db.Integer, primary_key=True)
    sender_id   = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    receiver_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    content     = db.Column(db.Text, nullable=False)
    created_at  = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    read_at     = db.Column(db.DateTime, nullable=True)
    sender      = db.relationship('User', foreign_keys=[sender_id])
    receiver    = db.relationship('User', foreign_keys=[receiver_id])

    def to_dict(self):
        return {
            'id':          self.id,
            'sender_id':   self.sender_id,
            'receiver_id': self.receiver_id,
            'sender_name': self.sender.full_name,
            'content':     self.content,
            'created_at':  self.created_at.isoformat(),
            'read_at':     self.read_at.isoformat() if self.read_at else None,
        }


class Report(db.Model):
    __tablename__ = 'reports'
    id         = db.Column(db.Integer, primary_key=True)
    patient_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    doctor_id  = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True)
    title      = db.Column(db.String(255), nullable=False)
    file_path  = db.Column(db.String(255), nullable=False)
    file_type  = db.Column(db.String(20),  nullable=False)
    file_size  = db.Column(db.Integer,     nullable=True)
    notes      = db.Column(db.Text,        nullable=True)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))
    patient    = db.relationship('User', foreign_keys=[patient_id])
    doctor     = db.relationship('User', foreign_keys=[doctor_id])

    def to_dict(self):
        return {
            'id':           self.id,
            'patient_id':   self.patient_id,
            'doctor_id':    self.doctor_id,
            'patient_name': self.patient.full_name if self.patient else None,
            'doctor_name':  self.doctor.full_name  if self.doctor  else None,
            'title':        self.title,
            'file_path':    self.file_path,
            'file_type':    self.file_type,
            'file_size':    self.file_size,
            'notes':        self.notes,
            'created_at':   self.created_at.isoformat(),
        }


# â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
# HELPERS
# â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•

def _ext(filename: str) -> str:
    return filename.rsplit('.', 1)[-1].lower() if '.' in filename else ''

def _allowed_image(f):  return _ext(f) in ALLOWED_IMAGE_EXT
def _allowed_report(f): return _ext(f) in ALLOWED_REPORT_EXT

def _gen_password(length=10) -> str:
    chars = string.ascii_letters + string.digits
    return ''.join(secrets.choice(chars) for _ in range(length))

def _chat_room(a: int, b: int) -> str:
    return f"chat_{min(a,b)}_{max(a,b)}"

manager = ManagerAgent()


# â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
# AUTH ROUTES
# â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•

@app.route('/api/auth/register', methods=['POST'])
def register():
    """Self-registration for doctors and patients."""
    data = request.get_json(silent=True) or {}
    required = ['username', 'password', 'full_name']
    if not all(data.get(k) for k in required):
        return jsonify({'error': 'username, password and full_name are required'}), 400
    role = data.get('role', 'doctor')
    if role not in ('doctor', 'patient'):
        return jsonify({'error': 'role must be doctor or patient'}), 400
    if User.query.filter_by(username=data['username']).first():
        return jsonify({'error': 'Username already taken'}), 409
    if data.get('email') and User.query.filter_by(email=data['email']).first():
        return jsonify({'error': 'Email already registered'}), 409
    user = User(
        username  = data['username'],
        full_name = data['full_name'],
        role      = role,
        email     = data.get('email'),
        phone     = data.get('phone'),
        specialty = data.get('specialty') if role == 'doctor' else None,
        force_password_change = False,
    )
    user.set_password(data['password'])
    db.session.add(user)
    db.session.commit()
    access  = create_access_token(identity=str(user.id))
    refresh = create_refresh_token(identity=str(user.id))
    return jsonify({'access_token': access, 'refresh_token': refresh, 'user': user.to_dict()}), 201


@app.route('/api/auth/login', methods=['POST'])
def login():
    data = request.get_json(silent=True) or {}
    user = User.query.filter_by(username=data.get('username')).first()
    if not user or not user.check_password(data.get('password', '')):
        return jsonify({'error': 'Invalid credentials'}), 401
    if not user.is_active:
        return jsonify({'error': 'Account disabled'}), 403
    access  = create_access_token(identity=str(user.id))
    refresh = create_refresh_token(identity=str(user.id))
    return jsonify({'access_token': access, 'refresh_token': refresh, 'user': user.to_dict()}), 200


@app.route('/api/auth/refresh', methods=['POST'])
@jwt_required(refresh=True)
def refresh():
    uid    = get_jwt_identity()
    access = create_access_token(identity=uid)
    return jsonify({'access_token': access}), 200


@app.route('/api/auth/logout', methods=['POST'])
@jwt_required()
def logout():
    jti = get_jwt()['jti']
    _blacklisted_jti.add(jti)
    return jsonify({'message': 'Logged out'}), 200


@app.route('/api/auth/me', methods=['GET'])
@jwt_required()
def me():
    uid  = int(get_jwt_identity())
    user = db.session.get(User, uid)
    if not user:
        return jsonify({'error': 'User not found'}), 404
    return jsonify({'user': user.to_dict()}), 200


@app.route('/api/auth/change-password', methods=['POST'])
@jwt_required()
def change_password():
    """Change password â€” clears force_password_change flag."""
    uid  = int(get_jwt_identity())
    user = db.session.get(User, uid)
    if not user:
        return jsonify({'error': 'User not found'}), 404
    data = request.get_json(silent=True) or {}
    new_pw = data.get('new_password', '')
    if len(new_pw) < 8:
        return jsonify({'error': 'Password must be at least 8 characters'}), 400
    # Require current password ONLY when the user chose their own (not force-change)
    if not user.force_password_change:
        current_pw = data.get('current_password', '')
        if not user.check_password(current_pw):
            return jsonify({'error': 'Current password is incorrect'}), 401
    user.set_password(new_pw)
    user.force_password_change = False
    db.session.commit()
    return jsonify({'message': 'Password changed successfully', 'user': user.to_dict()}), 200


# â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
# DOCTOR â†’ PATIENT MANAGEMENT
# â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•

@app.route('/api/doctor/patients', methods=['POST'])
@jwt_required()
def register_patient():
    """Doctor registers a new patient. Returns temp credentials."""
    doctor_id = int(get_jwt_identity())
    doctor    = db.session.get(User, doctor_id)
    if not doctor or doctor.role != 'doctor':
        return jsonify({'error': 'Forbidden'}), 403

    data = request.get_json(silent=True) or {}
    if not data.get('full_name') or not data.get('username'):
        return jsonify({'error': 'full_name and username are required'}), 400
    if User.query.filter_by(username=data['username']).first():
        return jsonify({'error': 'Username already taken'}), 409

    temp_pw = _gen_password(10)
    patient = User(
        username  = data['username'],
        full_name = data['full_name'],
        role      = 'patient',
        phone     = data.get('phone'),
        email     = data.get('email'),
    )
    patient.set_password(temp_pw)
    patient.force_password_change = True
    db.session.add(patient)
    db.session.flush()   # get patient.id before commit

    link = DoctorPatient(doctor_id=doctor_id, patient_id=patient.id, registered_by=doctor_id)
    db.session.add(link)
    db.session.commit()

    return jsonify({
        'patient':       patient.to_dict(),
        'temp_password': temp_pw,    # shown ONCE to doctor; never stored in plaintext
    }), 201


@app.route('/api/doctor/patients/link', methods=['POST'])
@jwt_required()
def link_existing_patient():
    """Link an already-registered patient account to this doctor by username."""
    doctor_id = int(get_jwt_identity())
    doctor    = db.session.get(User, doctor_id)
    if not doctor or doctor.role != 'doctor':
        return jsonify({'error': 'Forbidden'}), 403

    data     = request.get_json(silent=True) or {}
    username = (data.get('username') or '').strip()
    if not username:
        return jsonify({'error': 'username is required'}), 400

    patient = User.query.filter_by(username=username, role='patient').first()
    if not patient:
        return jsonify({'error': 'No patient account found with that username'}), 404

    existing = DoctorPatient.query.filter_by(doctor_id=doctor_id, patient_id=patient.id).first()
    if existing:
        return jsonify({'error': 'Patient is already linked to your account'}), 409

    link = DoctorPatient(doctor_id=doctor_id, patient_id=patient.id, registered_by=doctor_id)
    db.session.add(link)
    db.session.commit()
    return jsonify({'patient': patient.to_dict()}), 200


@app.route('/api/doctor/patients', methods=['GET'])
@jwt_required()
def list_patients():
    doctor_id = int(get_jwt_identity())
    doctor    = db.session.get(User, doctor_id)
    if not doctor or doctor.role != 'doctor':
        return jsonify({'error': 'Forbidden'}), 403

    links = DoctorPatient.query.filter_by(doctor_id=doctor_id).all()
    result = []
    for link in links:
        patient = db.session.get(User, link.patient_id)
        if not patient:
            continue
        rx_count = Prescription.query.filter_by(patient_id=patient.id).count()
        last_rx  = (Prescription.query
                    .filter_by(patient_id=patient.id)
                    .order_by(Prescription.created_at.desc())
                    .first())
        unread = (Message.query
                  .filter_by(sender_id=patient.id, receiver_id=doctor_id)
                  .filter(Message.read_at == None).count())
        result.append({
            **patient.to_dict(),
            'rx_count':   rx_count,
            'last_visit': last_rx.created_at.isoformat() if last_rx else None,
            'unread_msgs': unread,
            'linked_since': link.created_at.isoformat(),
        })
    return jsonify({'patients': result}), 200


@app.route('/api/doctor/patients/<int:patient_id>', methods=['GET'])
@jwt_required()
def get_patient_detail(patient_id):
    doctor_id = int(get_jwt_identity())
    doctor    = db.session.get(User, doctor_id)
    if not doctor or doctor.role != 'doctor':
        return jsonify({'error': 'Forbidden'}), 403

    link = DoctorPatient.query.filter_by(doctor_id=doctor_id, patient_id=patient_id).first()
    if not link:
        return jsonify({'error': 'Patient not linked to this doctor'}), 404

    try:
        patient = db.session.get(User, patient_id)
        prescriptions = (Prescription.query
                         .filter_by(patient_id=patient_id)
                         .order_by(Prescription.created_at.desc()).all())
        reports = (Report.query
                   .filter_by(patient_id=patient_id)
                   .order_by(Report.created_at.desc()).all())

        return jsonify({
            'patient':       patient.to_dict(),
            'prescriptions': [p.to_dict() for p in prescriptions],
            'reports':       [r.to_dict() for r in reports],
        }), 200
    except Exception as e:
        import traceback; traceback.print_exc()
        return jsonify({'error': f'Server error: {str(e)}'}), 500


# â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
# PATIENT â†’ DOCTOR MANAGEMENT
# â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•

@app.route('/api/patient/doctors', methods=['GET'])
@jwt_required()
def list_my_doctors():
    patient_id = int(get_jwt_identity())
    patient    = db.session.get(User, patient_id)
    if not patient or patient.role != 'patient':
        return jsonify({'error': 'Forbidden'}), 403

    links = DoctorPatient.query.filter_by(patient_id=patient_id).all()
    result = []
    for link in links:
        doctor = db.session.get(User, link.doctor_id)
        if not doctor:
            continue
        unread = (Message.query
                  .filter_by(sender_id=doctor.id, receiver_id=patient_id)
                  .filter(Message.read_at == None).count())
        result.append({**doctor.to_dict(), 'unread_msgs': unread,
                       'linked_since': link.created_at.isoformat()})
    return jsonify({'doctors': result}), 200


# â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
# PRESCRIPTIONS
# â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•

@app.route('/api/upload', methods=['POST'])
@jwt_required()
def upload_prescription():
    uploader_id = int(get_jwt_identity())
    uploader    = db.session.get(User, uploader_id)
    if not uploader:
        return jsonify({'error': 'Not found'}), 404

    if uploader.role == 'doctor':
        doctor_id      = uploader_id
        patient_id_str = request.form.get('patient_id')
        patient_id     = int(patient_id_str) if patient_id_str else None
        if patient_id:
            link = DoctorPatient.query.filter_by(doctor_id=doctor_id, patient_id=patient_id).first()
            if not link:
                return jsonify({'error': 'Patient not linked to this doctor'}), 403
    elif uploader.role == 'patient':
        patient_id = uploader_id
        doctor_id  = None
    else:
        return jsonify({'error': 'Forbidden'}), 403

    if 'file' not in request.files:
        return jsonify({'error': 'No file provided'}), 400
    file = request.files['file']
    if not file.filename or not _allowed_image(file.filename):
        return jsonify({'error': 'Invalid file type'}), 400

    filename        = secure_filename(file.filename)
    unique_filename = f"{uuid.uuid4()}_{filename}"
    file_path       = os.path.join(UPLOAD_DIR, unique_filename)
    file.save(file_path)

    rx = Prescription(image_path=unique_filename, doctor_id=doctor_id,
                      patient_id=patient_id, status='pending', progress_step=0)
    db.session.add(rx)
    db.session.commit()
    rx_id = rx.id

    # Process step-by-step in background; each stage commits so polling sees live progress
    def _process(rx_id, file_path):
        with app.app_context():
            rx = db.session.get(Prescription, rx_id)
            if not rx:
                return
            try:
                audio_filename = f"{rx.unique_id}.mp3"
                audio_path     = os.path.join(AUDIO_DIR, audio_filename)

                # Re-configure Gemini inside this tpool thread — the gRPC channel
                # created at startup is bound to the eventlet main thread and its
                # auth context is not carried into tpool real threads.
                import google.generativeai as _genai
                _genai.configure(api_key=os.getenv('GEMINI_API_KEY'))

                # ── Stage 1: OCR ─────────────────────────────────────────
                rx.progress_step = 1
                db.session.commit()
                vision_out = manager.vision.extract_text_from_image(file_path)

                # ── Stage 2: Medication normalisation ────────────────────
                cleaned    = manager.pharmacist.correct_medications(vision_out)
                rx.raw_text      = vision_out.get('raw_text')
                rx.progress_step = 2
                for med in cleaned.get('medications_clean', []):
                    db.session.add(Medication(
                        prescription_id=rx.id,
                        name=med.get('name'), dose=med.get('dose'),
                        schedule=med.get('schedule'), confidence=med.get('confidence'),
                    ))
                db.session.commit()

                # ── Stage 3: Urdu translation ─────────────────────────────
                rx.progress_step = 3
                db.session.commit()
                urdu_raw  = manager.linguist.generate_urdu_text(
                    cleaned.get('medications_clean', []), None
                )
                urdu_text = ManagerAgent._clean_for_tts(urdu_raw)
                rx.urdu_text     = urdu_text
                db.session.commit()

                # ── Stage 4: TTS (ElevenLabs with gTTS fallback) ────────────────
                rx.progress_step = 4
                db.session.commit()
                try:
                    manager.tts.synthesize_urdu(urdu_text, audio_path)
                    rx.audio_path = audio_filename
                except Exception as tts_err:
                    import traceback; traceback.print_exc()
                    print(f'TTS failed (non-fatal): {tts_err}')
                    rx.audio_path = None

                # ── Done ────────────────────────────────────────────────────────
                rx.status        = 'processed'
                rx.progress_step = 5
                db.session.commit()

            except Exception as e:
                import traceback; traceback.print_exc()
                rx.status        = 'error'
                rx.error_message = str(e)
                db.session.commit()

    # gunicorn --worker-class eventlet monkey-patches threading, so
    # threading.Thread creates a greenlet, not a real OS thread.
    # eventlet.tpool.execute runs _process in a genuine thread-pool thread,
    # which is required for the Gemini/httpx/asyncio calls to work correctly.
    import eventlet.tpool as _tpool
    socketio.start_background_task(_tpool.execute, _process, rx_id, file_path)
    return jsonify({'message': 'Processing started', 'prescription': rx.to_dict()}), 202


@app.route('/api/prescriptions', methods=['GET'])
@jwt_required()
def get_prescriptions():
    uid  = int(get_jwt_identity())
    user = db.session.get(User, uid)
    if user.role == 'doctor':
        rxs = (Prescription.query.filter_by(doctor_id=uid)
               .order_by(Prescription.created_at.desc()).all())
    else:
        rxs = (Prescription.query.filter_by(patient_id=uid)
               .order_by(Prescription.created_at.desc()).all())
    return jsonify({'prescriptions': [p.to_dict() for p in rxs], 'count': len(rxs)}), 200


@app.route('/api/prescriptions/<unique_id>', methods=['GET'])
@jwt_required()
def get_prescription(unique_id):
    uid = int(get_jwt_identity())
    rx  = Prescription.query.filter_by(unique_id=unique_id).first()
    if not rx:
        return jsonify({'error': 'Not found'}), 404
    if rx.doctor_id != uid and rx.patient_id != uid:
        return jsonify({'error': 'Forbidden'}), 403
    return jsonify({'prescription': rx.to_dict()}), 200


@app.route('/api/prescriptions/<unique_id>', methods=['DELETE'])
@jwt_required()
def delete_prescription(unique_id):
    uid = int(get_jwt_identity())
    rx  = Prescription.query.filter_by(unique_id=unique_id).first()
    if not rx:
        return jsonify({'error': 'Not found'}), 404
    if rx.doctor_id != uid and rx.patient_id != uid:
        return jsonify({'error': 'Forbidden'}), 403
    for path in [os.path.join(UPLOAD_DIR, rx.image_path),
                 os.path.join(AUDIO_DIR,  rx.audio_path) if rx.audio_path else None]:
        if path and os.path.exists(path):
            os.remove(path)
    db.session.delete(rx)
    db.session.commit()
    return jsonify({'message': 'Deleted'}), 200


# â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
# REPORTS
# â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•

@app.route('/api/reports', methods=['POST'])
@jwt_required()
def upload_report():
    uid     = int(get_jwt_identity())
    patient = db.session.get(User, uid)
    if not patient or patient.role != 'patient':
        return jsonify({'error': 'Only patients can upload reports'}), 403

    if 'file' not in request.files:
        return jsonify({'error': 'No file'}), 400
    file = request.files['file']
    if not file.filename or not _allowed_report(file.filename):
        return jsonify({'error': 'Invalid file type (pdf/doc/docx/image)'}), 400

    title     = request.form.get('title', file.filename)
    notes     = request.form.get('notes', '')
    doctor_id = request.form.get('doctor_id')
    if doctor_id:
        doctor_id = int(doctor_id)
        link = DoctorPatient.query.filter_by(doctor_id=doctor_id, patient_id=uid).first()
        if not link:
            return jsonify({'error': 'Doctor not linked'}), 403

    ext             = _ext(file.filename)
    unique_filename = f"{uuid.uuid4()}_{secure_filename(file.filename)}"
    file_path       = os.path.join(REPORTS_DIR, unique_filename)
    file.save(file_path)
    file_size = os.path.getsize(file_path)

    report = Report(
        patient_id=uid, doctor_id=doctor_id,
        title=title, file_path=unique_filename,
        file_type=ext, file_size=file_size, notes=notes,
    )
    db.session.add(report)
    db.session.commit()
    return jsonify({'report': report.to_dict()}), 201


@app.route('/api/reports', methods=['GET'])
@jwt_required()
def list_reports():
    uid  = int(get_jwt_identity())
    user = db.session.get(User, uid)
    if user.role == 'patient':
        reports = (Report.query.filter_by(patient_id=uid)
                   .order_by(Report.created_at.desc()).all())
    else:
        # doctor: see all reports from linked patients
        patient_ids = [l.patient_id for l in DoctorPatient.query.filter_by(doctor_id=uid).all()]
        reports = (Report.query.filter(Report.patient_id.in_(patient_ids))
                   .order_by(Report.created_at.desc()).all())
    return jsonify({'reports': [r.to_dict() for r in reports]}), 200


@app.route('/api/reports/<int:report_id>/file', methods=['GET'])
@jwt_required()
def download_report(report_id):
    uid    = int(get_jwt_identity())
    report = db.session.get(Report, report_id)
    if not report:
        return jsonify({'error': 'Not found'}), 404
    # Access: owner or linked doctor
    user = db.session.get(User, uid)
    if user.role == 'patient' and report.patient_id != uid:
        return jsonify({'error': 'Forbidden'}), 403
    if user.role == 'doctor':
        link = DoctorPatient.query.filter_by(doctor_id=uid, patient_id=report.patient_id).first()
        if not link:
            return jsonify({'error': 'Forbidden'}), 403
    return send_file(os.path.join(REPORTS_DIR, report.file_path))


@app.route('/api/reports/<int:report_id>', methods=['DELETE'])
@jwt_required()
def delete_report(report_id):
    uid    = int(get_jwt_identity())
    report = db.session.get(Report, report_id)
    if not report or report.patient_id != uid:
        return jsonify({'error': 'Not found or forbidden'}), 404
    path = os.path.join(REPORTS_DIR, report.file_path)
    if os.path.exists(path):
        os.remove(path)
    db.session.delete(report)
    db.session.commit()
    return jsonify({'message': 'Deleted'}), 200


# â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
# CHAT (REST fallback)
# â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•

@app.route('/api/chat/<int:peer_id>', methods=['GET'])
@jwt_required()
def get_chat(peer_id):
    uid = int(get_jwt_identity())
    msgs = (Message.query
            .filter(
                db.or_(
                    db.and_(Message.sender_id == uid,   Message.receiver_id == peer_id),
                    db.and_(Message.sender_id == peer_id, Message.receiver_id == uid),
                )
            )
            .order_by(Message.created_at.asc())
            .limit(100).all())
    # Mark messages from peer as read
    now = datetime.now(timezone.utc)
    for m in msgs:
        if m.receiver_id == uid and m.read_at is None:
            m.read_at = now
    db.session.commit()
    return jsonify({'messages': [m.to_dict() for m in msgs]}), 200


@app.route('/api/chat/<int:peer_id>', methods=['POST'])
@jwt_required()
def send_chat(peer_id):
    uid  = int(get_jwt_identity())
    data = request.get_json(silent=True) or {}
    content = (data.get('content') or '').strip()
    if not content:
        return jsonify({'error': 'Empty message'}), 400
    msg = Message(sender_id=uid, receiver_id=peer_id, content=content)
    db.session.add(msg)
    db.session.commit()
    payload = msg.to_dict()
    # Notify the receiver in real-time if they have an active socket connection
    room = _chat_room(uid, peer_id)
    socketio.emit('new_message', payload, room=room)
    return jsonify({'message': payload}), 201


@app.route('/api/chat/conversations', methods=['GET'])
@jwt_required()
def get_conversations():
    """List all unique chat partners with last message and unread count."""
    uid = int(get_jwt_identity())
    user = db.session.get(User, uid)

    if user.role == 'doctor':
        links = DoctorPatient.query.filter_by(doctor_id=uid).all()
        peer_ids = [l.patient_id for l in links]
    else:
        links = DoctorPatient.query.filter_by(patient_id=uid).all()
        peer_ids = [l.doctor_id for l in links]

    conversations = []
    for pid in peer_ids:
        peer = db.session.get(User, pid)
        if not peer:
            continue
        last_msg = (Message.query
                    .filter(
                        db.or_(
                            db.and_(Message.sender_id == uid,  Message.receiver_id == pid),
                            db.and_(Message.sender_id == pid, Message.receiver_id == uid),
                        )
                    )
                    .order_by(Message.created_at.desc()).first())
        unread = (Message.query
                  .filter_by(sender_id=pid, receiver_id=uid)
                  .filter(Message.read_at == None).count())
        conversations.append({
            'peer_id':      peer.id,
            'peer_name':    peer.full_name,
            'peer_role':    peer.role,
            'last_message': last_msg.content if last_msg else None,
            'last_msg_at':  last_msg.created_at.isoformat() if last_msg else None,
            'unread':       unread,
        })
    conversations.sort(key=lambda c: c['last_msg_at'] or '', reverse=True)
    return jsonify({'conversations': conversations}), 200


# â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
# STATIC FILE SERVING
# â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•

@app.route('/api/audio/<filename>', methods=['GET'])
def get_audio(filename):
    path = os.path.join(AUDIO_DIR, filename)
    if not os.path.exists(path):
        return jsonify({'error': 'Not found'}), 404
    return send_file(path, mimetype='audio/mpeg')


@app.route('/api/image/<filename>', methods=['GET'])
def get_image(filename):
    path = os.path.join(UPLOAD_DIR, filename)
    if not os.path.exists(path):
        return jsonify({'error': 'Not found'}), 404
    return send_file(path)


@app.route('/api/health', methods=['GET'])
def health():
    return jsonify({'status': 'healthy'}), 200


# â”€â”€â”€ Serve React static build â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
@app.route('/', defaults={'path': ''})
@app.route('/<path:path>')
def serve_spa(path):
    if path and os.path.exists(os.path.join(app.static_folder, path)):
        return send_from_directory(app.static_folder, path)
    return send_from_directory(app.static_folder, 'index.html')


# â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
# SOCKET.IO â€” REAL-TIME CHAT
# â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•

@socketio.on('join')
def on_join(data):
    """Client joins a private chat room. data = {token, peer_id}"""
    peer_id = data.get('peer_id')
    uid     = data.get('user_id')
    if uid and peer_id:
        room = _chat_room(int(uid), int(peer_id))
        join_room(room)
        emit('joined', {'room': room})


@socketio.on('send_message')
def on_send_message(data):
    """data = {sender_id, receiver_id, content}"""
    sender_id   = data.get('sender_id')
    receiver_id = data.get('receiver_id')
    content     = (data.get('content') or '').strip()
    if not (sender_id and receiver_id and content):
        return

    with app.app_context():
        msg = Message(sender_id=sender_id, receiver_id=receiver_id, content=content)
        db.session.add(msg)
        db.session.commit()
        payload = msg.to_dict()

    room = _chat_room(int(sender_id), int(receiver_id))
    emit('new_message', payload, room=room)


# â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
# INIT + RUN
# â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•

with app.app_context():
    db.create_all()

    # ── Idempotent schema migrations ──────────────────────────────────────────
    # Each migration runs independently; one failure won't block others.
    # FK constraints are intentionally omitted from ALTER TABLE to avoid
    # metadata locks that would cause 504s during backend startup.
    def _col_exists(table, col):
        with db.engine.connect() as c:
            r = c.execute(db.text(
                "SELECT COUNT(*) FROM information_schema.COLUMNS "
                "WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=:t AND COLUMN_NAME=:c"
            ), {'t': table, 'c': col})
            return r.scalar() > 0

    def _table_exists(table):
        with db.engine.connect() as c:
            r = c.execute(db.text(
                "SELECT COUNT(*) FROM information_schema.TABLES "
                "WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=:t"
            ), {'t': table})
            return r.scalar() > 0

    def _run(sql, label):
        try:
            with db.engine.connect() as c:
                c.execute(db.text(sql))
                c.commit()
            print(f"✓ Migration: {label}")
        except Exception as e:
            print(f"⚠  Migration skip [{label}]: {e}")

    if not _col_exists('users', 'force_password_change'):
        _run("ALTER TABLE users ADD COLUMN force_password_change TINYINT(1) NOT NULL DEFAULT 0",
             "users.force_password_change")

    if not _col_exists('prescription', 'patient_id'):
        _run("ALTER TABLE prescription ADD COLUMN patient_id INT",
             "prescription.patient_id")

    if not _col_exists('prescription', 'doctor_id'):
        _run("ALTER TABLE prescription ADD COLUMN doctor_id INT",
             "prescription.doctor_id")

    if not _col_exists('doctor_patient', 'registered_by'):
        _run("ALTER TABLE doctor_patient ADD COLUMN registered_by INT",
             "doctor_patient.registered_by")

    if not _col_exists('messages', 'read_at'):
        _run("ALTER TABLE messages ADD COLUMN read_at DATETIME",
             "messages.read_at")

    if not _col_exists('prescription', 'progress_step'):
        _run("ALTER TABLE prescription ADD COLUMN progress_step INT NOT NULL DEFAULT 0",
             "prescription.progress_step")

    # reports table — db.create_all() should handle it, but guard anyway
    if not _table_exists('reports'):
        _run("""
            CREATE TABLE reports (
                id         INT AUTO_INCREMENT PRIMARY KEY,
                patient_id INT NOT NULL,
                doctor_id  INT,
                title      VARCHAR(255) NOT NULL,
                file_path  VARCHAR(255) NOT NULL,
                file_type  VARCHAR(20)  NOT NULL,
                file_size  INT,
                notes      TEXT,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        """, "create reports table")

    print("✓ Database schema verified")



if __name__ == '__main__':
    host  = os.getenv('FLASK_HOST', '127.0.0.1')
    port  = int(os.getenv('FLASK_PORT', '5000'))
    debug = os.getenv('FLASK_DEBUG', 'True').lower() == 'true'
    print(f"MediScribe API v2 â†’ http://{host}:{port}")
    socketio.run(app, host=host, port=port, debug=debug)

