import type { Metadata } from "next";
import "../globals.css";
import { RuntimeEnv } from "@/components/RuntimeEnv";
import { AuthProvider } from "@/context/AuthContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";

export const metadata: Metadata = {
  title: "Campus | SEIDOR Training Portal",
  description: "Official SEIDOR employee training application for product expertise.",
};

export default function CampusRootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <RuntimeEnv />
      </head>
      <body className="bg-background">
        <AuthProvider>
          <ProtectedRoute>
            {children}
          </ProtectedRoute>
        </AuthProvider>
      </body>
    </html>
  );
}
