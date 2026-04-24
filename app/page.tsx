import QRCode from "qrcode";
import { headers } from "next/headers";

function getBaseUrl(): string {
  if (process.env.NEXT_PUBLIC_BASE_URL) {
    return process.env.NEXT_PUBLIC_BASE_URL.replace(/\/$/, "");
  }
  const h = headers();
  const host = h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

export default async function Home() {
  const base = getBaseUrl();
  const registerUrl = `${base}/register`;
  const qrDataUrl = await QRCode.toDataURL(registerUrl, {
    width: 512,
    margin: 1,
    color: { dark: "#000000", light: "#ffffff" },
  });

  return (
    <main className="page">
      <div className="card qr-wrap">
        <h1>Iconclave Registration</h1>
        <p className="subtitle" style={{ textAlign: "center" }}>
          Scan to register as an external participant
        </p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={qrDataUrl} alt="Registration QR code" />
        <div className="url">{registerUrl}</div>
        <a href="/register" style={{ marginTop: 8 }}>
          Or open the form directly →
        </a>
      </div>
    </main>
  );
}
