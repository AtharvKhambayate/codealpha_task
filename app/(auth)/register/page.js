"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function RegisterPage() {
    const [name, setName] = useState("");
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
            const res = await fetch("/api/register", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name, email, password }),
            });

            if (res.ok) {
                router.push("/login?registered=1");
            } else {
                const data = await res.json();
                setError(data.message || "Registration failed. Please try again.");
            }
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
                        Start building<br />
                        <span style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                            together today.
                        </span>
                    </h1>
                    <p style={{ color: '#94a3b8', fontSize: '1rem', lineHeight: 1.7, marginBottom: '2.5rem' }}>
                        Join thousands of teams who use FlowBoard to organize their work and ship faster.
                    </p>
                    <div style={{
                        background: 'rgba(99,102,241,0.08)',
                        border: '1px solid rgba(99,102,241,0.15)',
                        borderRadius: '12px',
                        padding: '1.25rem',
                    }}>
                        <p style={{ color: '#94a3b8', fontSize: '0.875rem', fontStyle: 'italic', lineHeight: 1.7, marginBottom: '0.75rem' }}>
                            "FlowBoard completely transformed how our team manages projects. The real-time updates are game-changing."
                        </p>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <div style={{
                                width: '28px', height: '28px', borderRadius: '50%',
                                background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                fontSize: '0.7rem', fontWeight: '700', color: '#fff'
                            }}>SK</div>
                            <div>
                                <p style={{ color: '#f1f5f9', fontSize: '0.75rem', fontWeight: '600' }}>Sarah K.</p>
                                <p style={{ color: '#64748b', fontSize: '0.7rem' }}>Product Manager</p>
                            </div>
                        </div>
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
                            Create your account
                        </h2>
                        <p style={{ color: '#64748b', fontSize: '0.9rem' }}>Free forever. No credit card required.</p>
                    </div>

                    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        <div className="form-group">
                            <label className="label">Full Name</label>
                            <input
                                type="text"
                                className="input"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="John Doe"
                                required
                                autoFocus
                            />
                        </div>

                        <div className="form-group">
                            <label className="label">Email</label>
                            <input
                                type="email"
                                className="input"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="name@company.com"
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label className="label">Password</label>
                            <input
                                type="password"
                                className="input"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="At least 8 characters"
                                required
                                minLength={6}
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
                                    <span style={{ animation: 'pulse 1s infinite' }}>⏳</span> Creating account...
                                </span>
                            ) : 'Create account →'}
                        </button>

                        <p style={{ fontSize: '0.75rem', color: '#64748b', textAlign: 'center', lineHeight: 1.5 }}>
                            By creating an account, you agree to our Terms of Service and Privacy Policy.
                        </p>
                    </form>

                    <p style={{ marginTop: '1.5rem', textAlign: 'center', color: '#64748b', fontSize: '0.875rem' }}>
                        Already have an account?{' '}
                        <Link href="/login" style={{
                            color: '#6366f1', fontWeight: '600', textDecoration: 'none'
                        }}>
                            Sign in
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
