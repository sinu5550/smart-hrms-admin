import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "HRMS Platform Console", description: "Platform owner administration console" };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
