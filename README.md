# My Tube

A minimal community video platform: upload, transcode to HLS, play.

## Run locally
1. `docker compose up -d`
2. `psql postgres://postgres:dev@localhost:5432/mytube -f schema.sql`
3. Create bucket `videos` at http://localhost:9001 (minio / minio123)
4. `cd api && npm install && npm run dev`  (terminal 1)
5. `cd api && npm run worker`               (terminal 2)
6. `cd web && npm install && npm run dev`   (terminal 3)
7. Open http://localhost:3000

## Stack
Next.js · Fastify · Postgres · Redis/BullMQ · MinIO · FFmpeg · hls.js
