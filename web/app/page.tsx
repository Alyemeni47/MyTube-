"use client";
import { useEffect, useState } from "react";

export default function Home() {
  const [videos, setVideos] = useState<any[]>([]);
  useEffect(() => {
    fetch("http://localhost:4000/videos").then(r => r.json()).then(setVideos);
  }, []);
  return (
    <div style={{ display: "grid", gap: 16 }}>
      {videos.map(v => (
        <a key={v.id} href={`/watch/${v.id}`} style={{ display: "block", padding: 12, border: "1px solid #ddd" }}>
          <strong>{v.title}</strong>
          <div>by {v.owner}</div>
        </a>
      ))}
    </div>
  );
}
