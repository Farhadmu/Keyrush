import type { Metadata } from 'next';
import './globals.css';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import AnimatedRacingBackdrop from '../components/AnimatedRacingBackdrop';
import CarCursorOverlay from '../components/CarCursorOverlay';

export const metadata: Metadata = {
  title: 'KEYRUSH — Action Multiplayer 3D Typing Racing Platform',
  description: 'Type Fast. Race Smart. Race 3D hypercars synchronized with your exact typing velocity in solo practice and 3–7 player multiplayer contest rooms.',
};

const themeInitScript = `
(function() {
  try {
    var saved = localStorage.getItem('keyrush_theme');
    var theme = saved === 'light' ? 'light' : 'dark';
    var root = document.documentElement;
    root.classList.remove('light', 'dark');
    root.classList.add(theme);
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-screen flex flex-col justify-between cyber-grid relative selection:bg-accent/30 selection:text-text">
        <AnimatedRacingBackdrop />
        <CarCursorOverlay />
        <div className="relative z-10 flex min-h-screen flex-col justify-between overflow-x-hidden">
          <Navbar />
          <main className="flex-1 w-full">{children}</main>
          <Footer />
        </div>
      </body>
    </html>
  );
}
