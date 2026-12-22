FROM node:24-bookworm-slim AS ui
WORKDIR /ui
COPY frontend/package*.json ./
RUN npm ci --include=dev --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

FROM python:3.11-slim-bookworm
WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PORT=10000
COPY requirements-deploy.txt ./
RUN pip install --no-cache-dir -r requirements-deploy.txt
COPY backend/ backend/
COPY configs/ configs/
COPY src/ src/
COPY data/ data/
COPY artifacts/ artifacts/
COPY --from=ui /ui/dist frontend/dist/
USER 10001:10001
RUN python -c "from backend.app import build_workspaces; assert len(build_workspaces()) == 29"
EXPOSE 10000
CMD ["sh", "-c", "exec python -m uvicorn backend.app:app --host 0.0.0.0 --port \"$PORT\""]
