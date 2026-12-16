"use client";
import { useEffect, useRef, useState } from "react";
import Hls from "hls.js";

export default function Watch({ params }: { params: { id: string } }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [video, setVideo] = useState<any>(null);

  useEffect(() => {
    fetch(`http://localhost:4000/videos/${params.id}`).then(r => r.json()).then(setVideo);
  }, [params.id]);

  useEffect(() => {
    if (!video?.hls_manifest_url || !ref.current) return;
    const v = ref.current;
    if (Hls.isSupported()) {
      const hls = new Hls();
      hls.loadSource(video.hls_manifest_url);
      hls.attachMedia(v);
      return () => hls.destroy();
    }
    v.src = video.hls_manifest_url;
  }, [video]);

  if (!video) return <p>Loading…</p>;
  return (
    <div style={{ maxWidth: 900 }}>
      <video ref={ref} controls style={{ width: "100%", background: "#000" }} />
      <h1>{video.title}</h1>
      <p>by {video.owner} · status: {video.status}</p>
    </div>
  );
}
