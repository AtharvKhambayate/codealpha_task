"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function LoginPage() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const router = useRouter();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            const res = await signIn("credentials", {
                email,
                password,
                redirect: false,
            });

            if (res.error) {
                setError("Invalid email or password. Please try again.");
                return;
            }

            router.push("/dashboard");
        } catch (err) {
            setError("Something went wrong. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{
            minHeight: '100vh',
            display: 'flex',
            position: 'relative',
        }}>
            {/* Left branding panel */}
            <div style={{
                flex: '1',
                display: 'none',
                flexDirection: 'column',
                justifyContent: 'center',
                padding: '3rem',
                background: 'linear-gradient(135deg, rgba(99,102,241,0.15) 0%, rgba(139,92,246,0.1) 100%)',
                borderRight: '1px solid rgba(99,102,241,0.15)',
                position: 'relative',
                overflow: 'hidden',
            }} className="auth-branding">
                {/* Decorative circles */}
                <div style={{
                    position: 'absolute', top: '-10%', right: '-10%',
                    width: '400px', height: '400px', borderRadius: '50%',
                    background: 'radial-gradient(circle, rgba(99,102,241,0.12) 0%, transparent 70%)',
                    pointerEvents: 'none'
                }} />
                <div style={{
                    position: 'absolute', bottom: '-10%', left: '-10%',
                    width: '300px', height: '300px', borderRadius: '50%',
                    background: 'radial-gradient(circle, rgba(139,92,246,0.1) 0%, transparent 70%)',
                    pointerEvents: 'none'
                }} />
                <div style={{ position: 'relative', zIndex: 1 }}>
                    <div style={{
                        display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '3rem'
                    }}>
                        <div style={{
                            width: '40px', height: '40px', borderRadius: '10px',
                            background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontSize: '1.2rem',
                        }}>⚡</div>
                        <span style={{ fontSize: '1.25rem', fontWeight: '800', color: '#f1f5f9' }}>FlowBoard</span>
                    </div>
                    <h1 style={{ fontSize: '2.5rem', fontWeight: '800', lineHeight: 1.2, marginBottom: '1rem', color: '#f1f5f9' }}>
                        Manage projects<br />
                        <span style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                            like a pro.
                        </span>
                    </h1>
                    <p style={{ color: '#94a3b8', fontSize: '1rem', lineHeight: 1.7, marginBottom: '2.5rem' }}>
                        Collaborate seamlessly, track progress in real-time, and ship projects faster with FlowBoard.
                    </p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        {['Kanban boards with drag & drop', 'Real-time team collaboration', 'Task assignment & comments'].map(f => (
                            <div key={f} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                <div style={{
                                    width: '20px', height: '20px', borderRadius: '50%',
                                    background: 'rgba(16,185,129,0.15)', border: '1px solid rgba(16,185,129,0.3)',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    flexShrink: 0, fontSize: '0.6rem', color: '#10b981'
                                }}>✓</div>
                                <span style={{ color: '#94a3b8', fontSize: '0.9rem' }}>{f}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Right form panel */}
            <div style={{
                flex: '1',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '2rem',
                minWidth: '320px',
            }}>
                {/* Mobile logo */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '2.5rem' }}>
                    <div style={{
                        width: '36px', height: '36px', borderRadius: '8px',
                        background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: '1rem',
                    }}>⚡</div>
                    <span style={{ fontSize: '1.1rem', fontWeight: '800', color: '#f1f5f9' }}>FlowBoard</span>
                </div>

                <div style={{ width: '100%', maxWidth: '400px' }}>
                    <div style={{ marginBottom: '2rem', textAlign: 'center' }}>
                        <h2 style={{ fontSize: '1.75rem', fontWeight: '800', color: '#f1f5f9', marginBottom: '0.5rem' }}>
                            Welcome back
                        </h2>
                        <p style={{ color: '#64748b', fontSize: '0.9rem' }}>Sign in to continue to your workspace</p>
                    </div>

                    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        <div className="form-group">
                            <label className="label">Email</label>
                            <input
                                type="email"
                                className="input"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="name@company.com"
                                required
                                autoFocus
                            />
                        </div>

                        <div className="form-group">
                            <label className="label">Password</label>
                            <input
                                type="password"
                                className="input"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="Enter your password"
                                required
                            />
                        </div>

                        {error && (
                            <div style={{
                                padding: '0.75rem 1rem',
                                borderRadius: 'var(--radius)',
                                background: 'var(--danger-bg)',
                                border: '1px solid rgba(239,68,68,0.2)',
                                color: 'var(--danger)',
                                fontSize: '0.875rem',
                                display: 'flex', alignItems: 'center', gap: '0.5rem'
                            }}>
                                ⚠️ {error}
                            </div>
                        )}

                        <button
                            type="submit"
                            className="btn btn-primary"
                            disabled={loading}
                            style={{ width: '100%', height: '2.75rem', fontSize: '0.95rem', marginTop: '0.25rem' }}
                        >
                            {loading ? (
                                <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    <span style={{ animation: 'pulse 1s infinite' }}>⏳</span> Signing in...
                                </span>
                            ) : 'Sign in →'}
                        </button>
                    </form>

                    <p style={{ marginTop: '1.5rem', textAlign: 'center', color: '#64748b', fontSize: '0.875rem' }}>
                        Don't have an account?{' '}
                        <Link href="/register" style={{
                            color: '#6366f1', fontWeight: '600', textDecoration: 'none'
                        }}>
                            Create one free
                        </Link>
                    </p>
                </div>
            </div>

            <style>{`
                @media (min-width: 768px) {
                    .auth-branding { display: flex !important; }
                }
            `}</style>
        </div>
    );
}
