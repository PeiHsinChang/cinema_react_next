import Image from "next/image";
import { useEffect, useState } from "react";
import QRCode from "qrcode";

export default function QrCodeGenerator() {
  const [text, setText] = useState("");
  const [qrCode, setQrCode] = useState<{ text: string; url: string } | null>(null);
  const qrDataUrl = text === qrCode?.text ? qrCode.url : "";

  useEffect(() => {
    if (!text.trim()) return;

    let active = true;

    QRCode.toDataURL(text, {
      width: 240,
      margin: 2,
      color: {
        dark: "#000000",
        light: "#ffffff",
      },
    })
      .then((url) => {
        if (active) setQrCode({ text, url });
      })
      .catch((err) => console.error("QR Code 生成失敗:", err));

    return () => {
      active = false;
    };
  }, [text]);

  return (
    <div className="flex flex-col items-center gap-4 p-6 border rounded-xl max-w-md mx-auto">
      <h1 className="text-xl font-bold">QR Code 產生器</h1>

      <input
        type="text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="請輸入網址或文字..."
        className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
      />

      {qrDataUrl && (
        <div className="flex flex-col items-center gap-3 mt-2">
          <Image
            width={192}
            height={192}
            unoptimized
            src={qrDataUrl}
            alt="Generated QR Code"
            className="w-48 h-48 border rounded-lg"
          />
          <a
            href={qrDataUrl}
            download="qrcode.png"
            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
          >
            下載 PNG
          </a>
        </div>
      )}
    </div>
  );
}
