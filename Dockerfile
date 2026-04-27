FROM python:3.10-slim

WORKDIR /app

# System deps for Pillow, mysql, etc.
RUN apt-get update && apt-get install -y \
    gcc default-libmysqlclient-dev pkg-config \
    && rm -rf /var/lib/apt/lists/*

COPY backend/requirements.txt .
RUN pip install -r requirements.txt

COPY backend/ .

# Persistent storage directories (bind-mounted in compose)
RUN mkdir -p uploads audio_outputs reports

EXPOSE 5000

# eventlet worker required for Flask-SocketIO
CMD ["gunicorn", "--worker-class", "eventlet", "-w", "1", "--bind", "0.0.0.0:5000", "app:app"]
