"use client";
import { useState } from "react";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [mode, setMode] = useState<"login" | "signup">("login");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const url = mode === "login" ? "/auth/login" : "/auth/signup";
    const body = mode === "login" ? { email, password } : { email, password, username };
    const res = await fetch(`http://localhost:4000${url}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (data.token) {
      localStorage.setItem("token", data.token);
      location.href = "/upload";
    } else alert(data.error);
  }

  return (
    <form onSubmit={submit} style={{ display: "grid", gap: 8, maxWidth: 300 }}>
      <h2>{mode === "login" ? "Log in" : "Sign up"}</h2>
      <input value={email} onChange={e => setEmail(e.target.value)} placeholder="email" />
      {mode === "signup" && (
        <input value={username} onChange={e => setUsername(e.target.value)} placeholder="username" />
      )}
      <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="password" />
      <button type="submit">{mode === "login" ? "Log in" : "Sign up"}</button>
      <button type="button" onClick={() => setMode(mode === "login" ? "signup" : "login")}>
        {mode === "login" ? "Need an account? Sign up" : "Have an account? Log in"}
      </button>
    </form>
  );
}
