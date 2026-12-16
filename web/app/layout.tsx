export const metadata = { title: "My Tube" };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui", margin: 0, padding: 16 }}>
        <header style={{ display: "flex", gap: 16, marginBottom: 24 }}>
          <a href="/">My Tube</a>
          <a href="/upload">Upload</a>
          <a href="/login">Login</a>
        </header>
        {children}
      </body>
    </html>
  );
}
