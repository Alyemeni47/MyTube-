import { Worker } from "bullmq";
import { S3Client, GetObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { createWriteStream } from "fs";
import { pipeline } from "stream/promises";
import { execFile } from "child_process";
import { promisify } from "util";
import { mkdir, readdir, readFile } from "fs/promises";
import path from "path";
import { db } from "./db.js";

const run = promisify(execFile);

const s3 = new S3Client({
  region: "us-east-1",
  endpoint: process.env.S3_ENDPOINT ?? "http://localhost:9000",
  forcePathStyle: true,
  credentials: {
    accessKeyId: process.env.S3_KEY ?? "minio",
    secretAccessKey: process.env.S3_SECRET ?? "minio123",
  },
});

new Worker(
  "transcode",
  async (job) => {
    const { videoId, key } = job.data;
    const workDir = `/tmp/${videoId}`;
    try {
      await mkdir(workDir, { recursive: true });
      const srcPath = path.join(workDir, "source.mp4");

      const obj = await s3.send(new GetObjectCommand({ Bucket: "videos", Key: key }));
      await pipeline(obj.Body as NodeJS.ReadableStream, createWriteStream(srcPath));

      await run("ffmpeg", [
        "-y", "-i", srcPath,
        "-filter_complex",
        "[0:v]split=2[v1][v2];[v1]scale=w=640:h=360[v1out];[v2]scale=w=1280:h=720[v2out]",
        "-map", "[v1out]", "-c:v:0", "libx264", "-b:v:0", "800k",
        "-map", "[v2out]", "-c:v:1", "libx264", "-b:v:1", "2800k",
        "-map", "a:0", "-c:a", "aac", "-b:a", "128k",
        "-map", "a:0", "-c:a", "aac", "-b:a", "128k",
        "-f", "hls", "-hls_time", "6", "-hls_playlist_type", "vod",
        "-master_pl_name", "master.m3u8",
        "-var_stream_map", "v:0,a:0 v:1,a:1",
        path.join(workDir, "stream_%v.m3u8"),
      ], { maxBuffer: 10 * 1024 * 1024 });

      for (const file of await readdir(workDir)) {
        if (file === "source.mp4") continue;
        await s3.send(new PutObjectCommand({
          Bucket: "videos",
          Key: `hls/${videoId}/${file}`,
          Body: await readFile(path.join(workDir, file)),
        }));
      }

      await db.query(
        `UPDATE videos SET status='ready', hls_manifest_url=$1 WHERE id=$2`,
        [`http://localhost:9000/videos/hls/${videoId}/master.m3u8`, videoId]
      );
      return { videoId, status: "ready" };
    } catch (err) {
      await db.query(`UPDATE videos SET status='failed' WHERE id=$1`, [videoId]);
      throw err;
    }
  },
  { connection: { host: process.env.REDIS_HOST ?? "localhost", port: 6379 } }
);

console.log("worker started");
