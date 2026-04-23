import type { Metadata } from "next";
import { Playfair_Display, Plus_Jakarta_Sans } from "next/font/google";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import "./globals.css";

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"]
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Garden Medical",
  description: "Plataforma de saúde preventiva por Dr. Gustavo Di Giusto.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <body
        className={`${jakarta.variable} ${playfair.variable}`}
        style={{ backgroundColor: '#050a0f', color: 'white', margin: 0, padding: 0, fontFamily: 'var(--font-jakarta), sans-serif' }}
      >
        {/* Fixed Background */}
        <div style={{
          position: 'fixed', inset: 0, zIndex: -1,
          backgroundImage: "url('https://images.unsplash.com/photo-1494548162494-384bba4ab999?q=80&w=2000&auto=format&fit=crop')",
          backgroundSize: 'cover', backgroundPosition: 'center',
        }}>
          <div style={{
            position: 'absolute', inset: 0,
            background: 'linear-gradient(to bottom, rgba(5,10,15,0.2) 0%, rgba(5,10,15,0.4) 60%, rgba(5,10,15,0.9) 100%)'
          }} />
        </div>
        
        <Navbar />

        {/* Content */}
        <main style={{
          minHeight: '100vh',
          paddingTop: '7rem',
          paddingBottom: '3rem',
          paddingLeft: 'clamp(1.5rem, 6vw, 5rem)',
          paddingRight: 'clamp(1.5rem, 6vw, 5rem)',
        }}>
          <div style={{ maxWidth: '1300px', margin: '0 auto', height: '100%', display: 'flex', flexDirection: 'column' }}>
            {children}
          </div>
        </main>

        <Footer />
      </body>
    </html>
  );
}
