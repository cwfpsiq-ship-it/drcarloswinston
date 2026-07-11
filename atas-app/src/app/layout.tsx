import type { Metadata } from 'next';
import Link from 'next/link';
import './globals.css';

export const metadata: Metadata = {
  title: 'Atas de Reunião',
  description: 'Grave reuniões, transcreva e gere atas automaticamente',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        <header className="topo">
          <div className="container topo-conteudo">
            <Link href="/" className="logo">
              🎙️ Atas de Reunião
            </Link>
            <Link href="/reuniao/nova" className="botao botao-primario">
              + Nova reunião
            </Link>
          </div>
        </header>
        <main className="container">{children}</main>
      </body>
    </html>
  );
}
