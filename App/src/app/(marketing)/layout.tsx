import type { Metadata } from "next";
import "../globals.css";

export const metadata: Metadata = {
  title: "Skills | SEIDOR Training Portal",
  description: "Official SEIDOR employee training application for product expertise.",
};

import { MainNavbar } from "@/components/MainNavbar";
import { AuthProvider } from "@/context/AuthContext"; // Corrigiendo el path a AuthContext

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="relative">
        <AuthProvider>
          <MainNavbar />
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
