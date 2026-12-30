import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "Narrative Radar — Global signal intelligence",
  description: "Track emerging global stories, catalysts and cultural narratives before they become mainstream.",
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}