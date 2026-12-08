
import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";
import Providers from "@/components/providers";
import Navbar from "@/components/navbar";
import Footer from "@/components/footer";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });
const grotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-display" });

export const metadata: Metadata = {
  title: {
    default: "LARAZH STORE GAMING — Level Up Your Gaming Experience",
    template: "%s | LARAZH STORE GAMING",
  },
  description:
    "Toko digital gaming premium untuk kebutuhan Roblox: Robux, item Fish It, dan jasa boosting. Proses cepat, aman, dan transparan.",
  keywords: ["robux", "fish it", "roblox store", "jasa boosting", "larazh store"],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${inter.variable} ${grotesk.variable}`}>
      <body className="font-sans">
        <Providers>
          <div className="flex min-h-screen flex-col">
            <Navbar />
            <main className="flex-1">{children}</main>
            <Footer />
          </div>
        </Providers>
      </body>
    </html>
  );
}
