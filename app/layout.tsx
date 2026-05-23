import type { Metadata } from "next";
import "./globals.css";
import ThemeToggleWrapper from "@/components/ThemeToggleWrapper";

export const metadata: Metadata = {
  title: "FeedbackFlow | AI Customer Feedback CRM Dashboard",
  description: "Smart internal CRM dashboard for small businesses to automatically ingest reviews, run AI sentiment analysis, category classification, priority tagging, and generate empathetic replies.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" style={{ colorScheme: "dark" }}>
      <head>
        {/* Inline script to prevent theme flashing during SSR */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                const storedTheme = localStorage.getItem('theme');
                if (storedTheme === 'light') {
                  document.documentElement.classList.remove('dark');
                  document.documentElement.style.colorScheme = 'light';
                } else {
                  document.documentElement.classList.add('dark');
                  document.documentElement.style.colorScheme = 'dark';
                }
              } catch (e) {}
            `,
          }}
        />
      </head>
      <body className="antialiased bg-background text-foreground transition-colors duration-300 min-h-screen flex flex-col">
        {/* Wrap content in a Client Component to safely toggle theme states */}
        <ThemeToggleWrapper>
          {children}
        </ThemeToggleWrapper>
      </body>
    </html>
  );
}
