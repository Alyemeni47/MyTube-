import Fastify from "fastify";
import cors from "@fastify/cors";
import jwt from "@fastify/jwt";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { Queue } from "bullmq";
import { randomUUID } from "crypto";
import { db } from "./db.js";
import { authRoutes } from "./auth.js";

const s3 = new S3Client({
  region: "us-east-1",
  endpoint: process.env.S3_ENDPOINT ?? "http://localhost:9000",
  forcePathStyle: true,
  credentials: {
    accessKeyId: process.env.S3_KEY ?? "minio",
    secretAccessKey: process.env.S3_SECRET ?? "minio123",
  },
});

const queue = new Queue("transcode", {
  connection: { host: process.env.REDIS_HOST ?? "localhost", port: 6379 },
});

const app = Fastify({ logger: true });
await app.register(cors, { origin: true });
await app.register(jwt, { secret: process.env.JWT_SECRET ?? "dev-secret-change-me" });
await authRoutes(app);

async function requireAuth(req: any, reply: any) {
  try { await req.jwtVerify(); }
  catch { reply.code(401).send({ error: "unauthorized" }); }
}

app.post("/videos/upload-url", { preHandler: requireAuth }, async (req: any) => {
  const { filename, title, description } = req.body as any;
  const videoId = randomUUID();
  const key = `raw/${videoId}/${filename}`;

  const uploadUrl = await getSignedUrl(
    s3,
    new PutObjectCommand({ Bucket: "videos", Key: key, ContentType: "video/mp4" }),
    { expiresIn: 600 }
  );

  await db.query(
    `INSERT INTO videos (id, owner_id, title, description, status)
     VALUES ($1,$2,$3,$4,'processing')`,
    [videoId, req.user.sub, title || filename, description || ""]
  );

  await queue.add("transcode", { videoId, key });
  return { videoId, uploadUrl };
});

app.get("/videos", async () => {
  const { rows } = await db.query(
    `SELECT v.id, v.title, v.thumbnail_url, v.duration_seconds, v.view_count,
            v.created_at, u.username AS owner
     FROM videos v JOIN users u ON u.id = v.owner_id
     WHERE v.status='ready'
     ORDER BY v.created_at DESC LIMIT 50`
  );
  return rows;
});

app.get("/videos/:id", async (req: any, reply) => {
  const { rows } = await db.query(
    `SELECT v.*, u.username AS owner FROM videos v
     JOIN users u ON u.id = v.owner_id WHERE v.id=$1`,
    [req.params.id]
  );
  if (!rows[0]) return reply.code(404).send({ error: "not found" });
  return rows[0];
});

await app.listen({ port: 4000, host: "0.0.0.0" });
