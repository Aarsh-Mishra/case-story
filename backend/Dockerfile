FROM python:3.12-slim
WORKDIR /app
COPY backend/requirements.txt backend/requirements.txt
RUN pip install --no-cache-dir -r backend/requirements.txt
COPY backend backend
COPY database database
CMD ["sh", "-c", "python -m backend.app.migrate && python -m backend.app.seed && python -m backend.app.main"]
