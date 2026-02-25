import { Inter } from 'next/font/google';
import './globals.css';
import AuthProvider from '../src/components/AuthProvider';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

export const metadata = {
    title: 'FlowBoard — Collaborative Project Management',
    description: 'Manage projects, assign tasks, collaborate with your team in real-time.',
};

export default function RootLayout({ children }) {
    return (
        <html lang="en">
            <body className={inter.className}>
                <AuthProvider>{children}</AuthProvider>
            </body>
        </html>
    );
}

