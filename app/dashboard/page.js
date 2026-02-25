"use client";

import { useSession, signOut } from "next-auth/react";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

const PROJECT_COLORS = [
    'linear-gradient(135deg, #6366f1, #8b5cf6)',
    'linear-gradient(135deg, #06b6d4, #3b82f6)',
    'linear-gradient(135deg, #10b981, #059669)',
    'linear-gradient(135deg, #f59e0b, #ef4444)',
    'linear-gradient(135deg, #ec4899, #8b5cf6)',
    'linear-gradient(135deg, #14b8a6, #6366f1)',
];

function getInitials(name) {
    return name?.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2) || '??';
}

export default function Dashboard() {
    const { data: session, status } = useSession();
    const [projects, setProjects] = useState([]);
    const [showModal, setShowModal] = useState(false);
    const [newTitle, setNewTitle] = useState("");
    const [newDesc, setNewDesc] = useState("");
    const [creating, setCreating] = useState(false);
    const [loading, setLoading] = useState(true);
    const router = useRouter();

    useEffect(() => {
        if (status === "unauthenticated") {
            router.push("/login");
        } else if (status === "authenticated") {
            fetchProjects();
        }
    }, [status, router]);

    const fetchProjects = async () => {
        setLoading(true);
        const res = await fetch("/api/projects");
        if (res.ok) {
            setProjects(await res.json());
        }
        setLoading(false);
    };

    const createProject = async (e) => {
        e.preventDefault();
        setCreating(true);
        const res = await fetch("/api/projects", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ title: newTitle, description: newDesc }),
        });

        if (res.ok) {
            setShowModal(false);
            setNewTitle("");
            setNewDesc("");
            fetchProjects();
        }
        setCreating(false);
    };

    const getTotalTasks = (project) => project.tasks?.length || project._count?.tasks || 0;
    const getDoneTasks = (project) => project.tasks?.filter(t => t.status === 'DONE').length || 0;
    const getProgress = (project) => {
        const total = getTotalTasks(project);
        if (!total) return 0;
        return Math.round((getDoneTasks(project) / total) * 100);
    };

    if (status === "loading") {
        return (
            <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <div style={{ textAlign: 'center' }}>
                    <div style={{
                        width: '48px', height: '48px', borderRadius: '12px',
                        background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: '1.5rem', margin: '0 auto 1rem'
                    }}>⚡</div>
                    <p style={{ color: '#64748b' }}>Loading your workspace...</p>
                </div>
            </div>
        );
    }

    const totalTasks = projects.reduce((sum, p) => sum + getTotalTasks(p), 0);
    const doneTasks = projects.reduce((sum, p) => sum + getDoneTasks(p), 0);
    const inProgressTasks = projects.reduce((sum, p) =>
        sum + (p.tasks?.filter(t => t.status === 'IN_PROGRESS').length || 0), 0);

    return (
        <div style={{ minHeight: '100vh', paddingBottom: '4rem' }}>
            {/* Top Nav */}
            <nav style={{
                background: 'rgba(15,17,23,0.85)',
                backdropFilter: 'blur(12px)',
                borderBottom: '1px solid rgba(99,102,241,0.12)',
                position: 'sticky', top: 0, zIndex: 100,
            }}>
                <div className="container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: '64px' }}>
                    <Link href="/dashboard" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                        <div style={{
                            width: '32px', height: '32px', borderRadius: '8px',
                            background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.9rem'
                        }}>⚡</div>
                        <span style={{ fontWeight: '800', fontSize: '1rem', color: '#f1f5f9' }}>FlowBoard</span>
                    </Link>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <button
                            className="btn btn-primary"
                            onClick={() => setShowModal(true)}
                            style={{ fontSize: '0.85rem', padding: '0.45rem 1rem' }}
                        >
                            + New Project
                        </button>
                        <div style={{
                            display: 'flex', alignItems: 'center', gap: '0.6rem',
                            padding: '0.3rem 0.75rem',
                            background: 'rgba(255,255,255,0.04)',
                            border: '1px solid rgba(255,255,255,0.08)',
                            borderRadius: '999px',
                            cursor: 'pointer',
                        }} onClick={() => signOut({ callbackUrl: '/login' })}>
                            <div style={{
                                width: '26px', height: '26px', borderRadius: '50%',
                                background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                fontSize: '0.65rem', fontWeight: '700', color: '#fff', flexShrink: 0
                            }}>
                                {getInitials(session?.user?.name)}
                            </div>
                            <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>{session?.user?.name?.split(' ')[0]}</span>
                            <span style={{ color: '#64748b', fontSize: '0.75rem' }}>Sign out</span>
                        </div>
                    </div>
                </div>
            </nav>

            <div className="container" style={{ paddingTop: '2rem' }}>
                {/* Welcome Header */}
                <div style={{ marginBottom: '2rem' }}>
                    <h1 style={{ fontSize: '1.75rem', fontWeight: '800', color: '#f1f5f9', marginBottom: '0.25rem' }}>
                        Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'}, {session?.user?.name?.split(' ')[0]} 👋
                    </h1>
                    <p style={{ color: '#64748b', fontSize: '0.9rem' }}>Here's what's happening across your projects.</p>
                </div>

                {/* Stats Row */}
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
                    gap: '1rem',
                    marginBottom: '2.5rem'
                }}>
                    {[
                        { label: 'Projects', value: projects.length, icon: '📋', color: '#6366f1' },
                        { label: 'Total Tasks', value: totalTasks, icon: '✅', color: '#8b5cf6' },
                        { label: 'In Progress', value: inProgressTasks, icon: '🔄', color: '#f59e0b' },
                        { label: 'Completed', value: doneTasks, icon: '🏆', color: '#10b981' },
                    ].map(stat => (
                        <div key={stat.label} style={{
                            background: 'rgba(26,31,46,0.8)',
                            border: '1px solid rgba(148,163,184,0.08)',
                            borderRadius: '12px',
                            padding: '1.1rem',
                            display: 'flex', alignItems: 'center', gap: '0.875rem',
                            backdropFilter: 'blur(12px)',
                        }}>
                            <div style={{
                                width: '40px', height: '40px', borderRadius: '10px',
                                background: `${stat.color}18`,
                                border: `1px solid ${stat.color}30`,
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                fontSize: '1.1rem', flexShrink: 0
                            }}>{stat.icon}</div>
                            <div>
                                <p style={{ fontSize: '1.5rem', fontWeight: '800', color: '#f1f5f9', lineHeight: 1 }}>{stat.value}</p>
                                <p style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.2rem' }}>{stat.label}</p>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Projects Grid */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                    <h2 style={{ fontSize: '1.1rem', fontWeight: '700', color: '#f1f5f9' }}>Your Projects</h2>
                    <span style={{ fontSize: '0.8rem', color: '#64748b' }}>{projects.length} project{projects.length !== 1 ? 's' : ''}</span>
                </div>

                {loading ? (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.25rem' }}>
                        {[1, 2, 3].map(i => (
                            <div key={i} style={{ height: '200px', borderRadius: '14px' }} className="skeleton" />
                        ))}
                    </div>
                ) : projects.length === 0 ? (
                    <div style={{
                        textAlign: 'center', padding: '5rem 2rem',
                        background: 'rgba(26,31,46,0.5)',
                        border: '1px dashed rgba(99,102,241,0.2)',
                        borderRadius: '20px'
                    }}>
                        <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🚀</div>
                        <h3 style={{ color: '#f1f5f9', fontWeight: '700', marginBottom: '0.5rem' }}>No projects yet</h3>
                        <p style={{ color: '#64748b', marginBottom: '1.5rem', fontSize: '0.9rem' }}>Create your first project and start organizing your work</p>
                        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
                            + Create First Project
                        </button>
                    </div>
                ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.25rem' }}>
                        {projects.map((project, idx) => {
                            const progress = getProgress(project);
                            const total = getTotalTasks(project);
                            const done = getDoneTasks(project);
                            const colorIdx = idx % PROJECT_COLORS.length;
                            return (
                                <Link key={project.id} href={`/project/${project.id}`} style={{ textDecoration: 'none' }}>
                                    <div style={{
                                        background: 'rgba(26,31,46,0.8)',
                                        border: '1px solid rgba(148,163,184,0.08)',
                                        borderRadius: '14px',
                                        overflow: 'hidden',
                                        cursor: 'pointer',
                                        backdropFilter: 'blur(12px)',
                                        transition: 'transform 0.2s, box-shadow 0.2s, border-color 0.2s',
                                        display: 'flex', flexDirection: 'column',
                                    }}
                                        onMouseEnter={e => {
                                            e.currentTarget.style.transform = 'translateY(-3px)';
                                            e.currentTarget.style.boxShadow = '0 12px 40px rgba(0,0,0,0.4), 0 0 0 1px rgba(99,102,241,0.3)';
                                            e.currentTarget.style.borderColor = 'rgba(99,102,241,0.3)';
                                        }}
                                        onMouseLeave={e => {
                                            e.currentTarget.style.transform = 'translateY(0)';
                                            e.currentTarget.style.boxShadow = 'none';
                                            e.currentTarget.style.borderColor = 'rgba(148,163,184,0.08)';
                                        }}>
                                        {/* Color header bar */}
                                        <div style={{ height: '5px', background: PROJECT_COLORS[colorIdx] }} />

                                        <div style={{ padding: '1.25rem', flex: 1, display: 'flex', flexDirection: 'column' }}>
                                            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                                                <div style={{
                                                    width: '38px', height: '38px', borderRadius: '10px',
                                                    background: PROJECT_COLORS[colorIdx],
                                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                    fontSize: '1.1rem', flexShrink: 0
                                                }}>
                                                    📋
                                                </div>
                                                <span style={{
                                                    fontSize: '0.7rem', fontWeight: '600', color: '#64748b',
                                                    background: 'rgba(255,255,255,0.04)',
                                                    border: '1px solid rgba(255,255,255,0.08)',
                                                    borderRadius: '999px',
                                                    padding: '0.2rem 0.6rem'
                                                }}>
                                                    {total} task{total !== 1 ? 's' : ''}
                                                </span>
                                            </div>
                                            <h3 style={{ fontSize: '1rem', fontWeight: '700', color: '#f1f5f9', marginBottom: '0.4rem', lineHeight: 1.3 }}>
                                                {project.title}
                                            </h3>
                                            <p style={{ fontSize: '0.82rem', color: '#64748b', marginBottom: '1rem', flex: 1, lineHeight: 1.5 }}>
                                                {project.description || 'No description provided.'}
                                            </p>

                                            {/* Progress bar */}
                                            <div>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
                                                    <span style={{ fontSize: '0.72rem', color: '#64748b' }}>Progress</span>
                                                    <span style={{ fontSize: '0.72rem', color: '#94a3b8', fontWeight: '600' }}>{done}/{total} done</span>
                                                </div>
                                                <div style={{ height: '4px', background: 'rgba(255,255,255,0.06)', borderRadius: '999px', overflow: 'hidden' }}>
                                                    <div style={{
                                                        height: '100%', width: `${progress}%`,
                                                        background: progress === 100 ? '#10b981' : PROJECT_COLORS[colorIdx],
                                                        borderRadius: '999px',
                                                        transition: 'width 0.5s ease'
                                                    }} />
                                                </div>
                                            </div>

                                            <div style={{ marginTop: '0.875rem', fontSize: '0.72rem', color: '#64748b' }}>
                                                Updated {new Date(project.updatedAt).toLocaleDateString()}
                                            </div>
                                        </div>
                                    </div>
                                </Link>
                            );
                        })}

                        {/* Add project card */}
                        <div
                            onClick={() => setShowModal(true)}
                            style={{
                                background: 'rgba(26,31,46,0.4)',
                                border: '2px dashed rgba(99,102,241,0.2)',
                                borderRadius: '14px',
                                cursor: 'pointer',
                                display: 'flex', flexDirection: 'column',
                                alignItems: 'center', justifyContent: 'center',
                                minHeight: '180px', gap: '0.75rem',
                                transition: 'border-color 0.2s, background 0.2s',
                            }}
                            onMouseEnter={e => {
                                e.currentTarget.style.borderColor = 'rgba(99,102,241,0.5)';
                                e.currentTarget.style.background = 'rgba(99,102,241,0.05)';
                            }}
                            onMouseLeave={e => {
                                e.currentTarget.style.borderColor = 'rgba(99,102,241,0.2)';
                                e.currentTarget.style.background = 'rgba(26,31,46,0.4)';
                            }}
                        >
                            <div style={{
                                width: '44px', height: '44px', borderRadius: '50%',
                                background: 'rgba(99,102,241,0.1)',
                                border: '1px solid rgba(99,102,241,0.2)',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                fontSize: '1.3rem', color: '#6366f1'
                            }}>+</div>
                            <span style={{ fontSize: '0.875rem', fontWeight: '600', color: '#6366f1' }}>New Project</span>
                        </div>
                    </div>
                )}
            </div>

            {/* Create Project Modal */}
            {showModal && (
                <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setShowModal(false)}>
                    <div className="modal">
                        <div className="modal-header">
                            <div>
                                <h2 style={{ fontSize: '1.1rem', fontWeight: '700', color: '#f1f5f9' }}>Create New Project</h2>
                                <p style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '0.2rem' }}>Set up a new workspace for your team</p>
                            </div>
                            <button className="btn btn-ghost" onClick={() => setShowModal(false)} style={{ padding: '0.3rem', fontSize: '1.2rem' }}>✕</button>
                        </div>
                        <form onSubmit={createProject}>
                            <div className="modal-body">
                                <div className="form-group">
                                    <label className="label">Project Name *</label>
                                    <input
                                        className="input"
                                        placeholder="e.g. Marketing Campaign Q1"
                                        value={newTitle}
                                        onChange={(e) => setNewTitle(e.target.value)}
                                        required
                                        autoFocus
                                    />
                                </div>
                                <div className="form-group">
                                    <label className="label">Description</label>
                                    <textarea
                                        className="input"
                                        placeholder="What is this project about? (optional)"
                                        value={newDesc}
                                        onChange={(e) => setNewDesc(e.target.value)}
                                        rows={3}
                                        style={{ minHeight: '80px', resize: 'vertical' }}
                                    />
                                </div>
                            </div>
                            <div className="modal-footer">
                                <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)}>Cancel</button>
                                <button type="submit" className="btn btn-primary" disabled={creating}>
                                    {creating ? '⏳ Creating...' : '✓ Create Project'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
