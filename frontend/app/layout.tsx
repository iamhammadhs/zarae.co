import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Zarae Partners Ledger",
  description: "Partner ledger, expenses, and sales for zarae.co",
};

// Applied before paint so an explicit light/dark choice (see Settings page)
// doesn't flash the system-preference theme first. No stored value = leave
// the attribute off entirely, which falls back to prefers-color-scheme.
const THEME_BOOTSTRAP = `
(function () {
  try {
    var t = localStorage.getItem("zarae-theme");
    if (t === "light" || t === "dark") document.documentElement.setAttribute("data-theme", t);
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP }} />
      </head>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
