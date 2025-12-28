import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import 'katex/dist/katex.min.css';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
    title: 'EduMate AI - Your AI-Powered Educational Assistant',
    description: 'Hybrid AI platform for educational tools including quiz generation, academic paraphrasing, and research summarization',
};

export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <html lang="en">
            <body className={inter.className} suppressHydrationWarning={true}>{children}</body>
        </html>
    );
}
