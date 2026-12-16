"use client";
export default function Upload() {
  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const file = (form.elements.namedItem("file") as HTMLInputElement).files![0];
    const title = (form.elements.namedItem("title") as HTMLInputElement).value;
    const token = localStorage.getItem("token");
    if (!token) return (location.href = "/login");

    const res = await fetch("http://localhost:4000/videos/upload-url", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ filename: file.name, title }),
    });
    const data = await res.json();
    if (!res.ok) return alert(data.error || "upload failed");
    await fetch(data.uploadUrl, { method: "PUT", body: file });
    alert("Uploaded! Transcoding in progress…");
    location.href = `/watch/${data.videoId}`;
  }
  return (
    <form onSubmit={onSubmit} style={{ display: "grid", gap: 8, maxWidth: 400 }}>
      <h2>Upload</h2>
      <input name="title" placeholder="title" required />
      <input type="file" name="file" accept="video/mp4" required />
      <button type="submit">Upload</button>
    </form>
  );
}
