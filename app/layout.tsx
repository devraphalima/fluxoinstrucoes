import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "CPU Lab | Fluxo de Instruções", description: "Simulador interativo do ciclo de instruções de uma CPU." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="pt-BR"><body>{children}</body></html>; }
