import "./style.css";
import type { ReactNode } from "react";
import Link from "next/link";

export const metadata = {
  title: "IntakeStudio",
  description: "Versioned community applications",
};
export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a className="skip" href="#main">
          Skip to content
        </a>
        <header className="site">
          <div>
            <Link href="/">IntakeStudio</Link>
            <p>Community applications</p>
          </div>
        </header>
        <main id="main">{children}</main>
      </body>
    </html>
  );
}
