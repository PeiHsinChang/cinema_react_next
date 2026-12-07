import Head from "next/head";
import QrCodeGenerator from "../components/QrCodeGenerator";

export default function QrCodePage() {
  return (
    <>
      <Head>
        <title>QR Code 產生器</title>
      </Head>

      <main className="min-h-screen flex items-center justify-center p-6">
        <QrCodeGenerator />
      </main>
    </>
  );
}
