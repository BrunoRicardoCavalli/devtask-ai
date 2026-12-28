
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DevTask AI | Gerenciador de Tarefas",
  description:
    "Gerencie tarefas, acompanhe indicadores e utilize inteligência artificial para organizar seu trabalho.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
