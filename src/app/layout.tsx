import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import { SearchProvider } from "./_search/search-provider";
import { SiteHeader } from "./site-header";
import "./globals.css";

// next/font downloads the fonts at build time and serves them from the site: the kiosk asks nothing of
// Google while a visitor types. Each font is exposed as a CSS variable, used by the tokens of globals.css.
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "OSINT Open Doors", template: "%s | OSINT Open Doors" },
  description: "Découvre ce qu'internet sait de toi et apprends à te protéger.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="fr"
      className={`${inter.variable} ${spaceGrotesk.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <SearchProvider>
          <SiteHeader />
          {children}
        </SearchProvider>
      </body>
    </html>
  );
}
