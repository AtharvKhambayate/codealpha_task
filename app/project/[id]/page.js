"use client";

import { useSession, signOut } from "next-auth/react";
import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import socket from "@/lib/socket";

function getInitials(name) {
    return name?.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2) || '?';
}

const COLUMNS = [
    {
        id: 'TODO', label: 'To Do', emoji: '📋',
        color: '#6366f1', bg: 'rgba(99,102,241,0.08)', border: 'rgba(99,102,241,0.2)'
    },
    {
        id: 'IN_PROGRESS', label: 'In Progress', emoji: '🔄',
        color: '#f59e0b', bg: 'rgba(245,158,11,0.08)', border: 'rgba(245,158,11,0.2)'
    },
    {
        id: 'DONE', label: 'Done', emoji: '✅',
        color: '#10b981', bg: 'rgba(16,185,129,0.08)', border: 'rgba(16,185,129,0.2)'
    },
];

export default function ProjectBoard({ params }) {
    const { id } = params;
    const { data: session, status } = useSession();
    const [project, setProject] = useState(null);
    const [tasks, setTasks] = useState([]);
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [dragOverCol, setDragOverCol] = useState(null);

    // Task modal
    const [selectedTask, setSelectedTask] = useState(null);
    const [taskEditMode, setTaskEditMode] = useState(false);
    const [editTitle, setEditTitle] = useState('');
    const [editDesc, setEditDesc] = useState('');
    const [editAssignee, setEditAssignee] = useState('');
    const [savingTask, setSavingTask] = useState(false);

    // Comment
    const [newComment, setNewComment] = useState('');
    const [sendingComment, setSendingComment] = useState(false);

    // New task modal
    const [showAddTask, setShowAddTask] = useState(null); // column id
    const [newTaskTitle, setNewTaskTitle] = useState('');
    const [newTaskDesc, setNewTaskDesc] = useState('');
    const [newTaskAssignee, setNewTaskAssignee] = useState('');
    const [addingTask, setAddingTask] = useState(false);

    // Notifications
    const [notifications, setNotifications] = useState([]);

    const router = useRouter();

    const addNotification = (message, type = 'info') => {
        const id = Date.now();
        setNotifications(prev => [...prev, { id, message, type }]);
        setTimeout(() => setNotifications(prev => prev.filter(n => n.id !== id)), 3500);
    };

    const fetchProject = useCallback(async () => {
        const res = await fetch(`/api/projects/${id}`);
        if (res.ok) {
            const data = await res.json();
            setProject(data);
            setTasks(data.tasks || []);
        } else if (res.status === 404) {
            router.push('/dashboard');
        }
        setLoading(false);
    }, [id, router]);

    useEffect(() => {
        if (status === "unauthenticated") {
            router.push("/login");
            return;
        }
        if (status !== "authenticated") return;

        fetchProject();

        socket.emit('join-project', id);

        socket.on('task-updated', (updatedTask) => {
            setTasks(prev => prev.map(t => t.id === updatedTask.id ? updatedTask : t));
            if (selectedTask?.id === updatedTask.id) {
                setSelectedTask(updatedTask);
            }
            addNotification(`Task "${updatedTask.title}" was updated`, 'info');
        });

        socket.on('task-created', (newTask) => {
            setTasks(prev => {
                if (prev.find(t => t.id === newTask.id)) return prev;
                return [...prev, newTask];
            });
        });

        socket.on('task-deleted', ({ id: taskId }) => {
            setTasks(prev => prev.filter(t => t.id !== taskId));
            if (selectedTask?.id === taskId) setSelectedTask(null);
        });

        return () => {
            socket.off('task-updated');
            socket.off('task-created');
            socket.off('task-deleted');
            socket.emit('leave-project', id);
        };
    }, [status, id, router, fetchProject]);

    // Drag & drop
    const onDragStart = (e, taskId) => {
        e.dataTransfer.setData("taskId", taskId);
        e.dataTransfer.effectAllowed = 'move';
    };

    const onDragOver = (e, colId) => {
        e.preventDefault();
        setDragOverCol(colId);
    };

    const onDragLeave = () => setDragOverCol(null);

    const onDrop = async (e, colStatus) => {
        const taskId = e.dataTransfer.getData("taskId");
        setDragOverCol(null);
        if (!taskId) return;

        const task = tasks.find(t => t.id === taskId);
        if (!task || task.status === colStatus) return;

        setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: colStatus } : t));

        await fetch("/api/tasks", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id: taskId, status: colStatus }),
        });
    };

    // Open task detail
    const openTask = (task) => {
        setSelectedTask(task);
        setEditTitle(task.title);
        setEditDesc(task.description || '');
        setEditAssignee(task.assigneeId || '');
        setTaskEditMode(false);
        setNewComment('');
    };

    const saveTask = async () => {
        setSavingTask(true);
        const res = await fetch("/api/tasks", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                id: selectedTask.id,
                title: editTitle,
                description: editDesc,
                assigneeId: editAssignee || null,
            }),
        });
        if (res.ok) {
            const updated = await res.json();
            setTasks(prev => prev.map(t => t.id === updated.id ? updated : t));
            setSelectedTask(updated);
            setTaskEditMode(false);
            addNotification('Task updated successfully', 'success');
        }
        setSavingTask(false);
    };

    const deleteTask = async (taskId) => {
        if (!confirm('Delete this task?')) return;
        const res = await fetch(`/api/tasks?id=${taskId}`, { method: 'DELETE' });
        if (res.ok) {
            setTasks(prev => prev.filter(t => t.id !== taskId));
            setSelectedTask(null);
            addNotification('Task deleted', 'info');
        }
    };

    const addComment = async (e) => {
        e.preventDefault();
        if (!newComment.trim()) return;
        setSendingComment(true);
        const res = await fetch(`/api/tasks/${selectedTask.id}/comments`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ content: newComment }),
        });
        if (res.ok) {
            const comment = await res.json();
            const updatedTask = {
                ...selectedTask,
                comments: [...(selectedTask.comments || []), comment]
            };
            setSelectedTask(updatedTask);
            setTasks(prev => prev.map(t => t.id === updatedTask.id ? updatedTask : t));
            setNewComment('');
        }
        setSendingComment(false);
    };

    const createTask = async (e) => {
        e.preventDefault();
        setAddingTask(true);
        const res = await fetch("/api/tasks", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                title: newTaskTitle,
                description: newTaskDesc,
                projectId: id,
                status: showAddTask,
                assigneeId: newTaskAssignee || null,
            }),
        });
        if (res.ok) {
            const newTask = await res.json();
            setTasks(prev => {
                if (prev.find(t => t.id === newTask.id)) return prev;
                return [...prev, newTask];
            });
            setNewTaskTitle('');
            setNewTaskDesc('');
            setNewTaskAssignee('');
            setShowAddTask(null);
            addNotification('Task created!', 'success');
        }
        setAddingTask(false);
    };

    const changeTaskStatus = async (taskId, newStatus) => {
        setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: newStatus } : t));
        if (selectedTask?.id === taskId) setSelectedTask(prev => ({ ...prev, status: newStatus }));
        await fetch("/api/tasks", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id: taskId, status: newStatus }),
        });
    };

    if (status === "loading" || loading) {
        return (
            <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <div style={{ textAlign: 'center' }}>
                    <div style={{
                        width: '48px', height: '48px', borderRadius: '12px',
                        background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: '1.5rem', margin: '0 auto 1rem'
                    }}>⚡</div>
                    <p style={{ color: '#64748b' }}>Loading board...</p>
                </div>
            </div>
        );
    }

    return (
        <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
            {/* Top Nav */}
            <nav style={{
                background: 'rgba(15,17,23,0.9)',
                backdropFilter: 'blur(12px)',
                borderBottom: '1px solid rgba(99,102,241,0.12)',
                position: 'sticky', top: 0, zIndex: 100,
                flexShrink: 0
            }}>
                <div style={{
                    maxWidth: '100%', padding: '0 1.5rem',
                    display: 'flex', alignItems: 'center', height: '60px', gap: '1rem'
                }}>
                    <Link href="/dashboard" style={{
                        display: 'flex', alignItems: 'center', gap: '0.5rem',
                        color: '#94a3b8', textDecoration: 'none', fontSize: '0.85rem',
                        fontWeight: '500',
                        padding: '0.4rem 0.75rem',
                        borderRadius: '8px',
                        border: '1px solid rgba(255,255,255,0.06)',
                        transition: 'all 0.2s',
                    }}>
                        ← Dashboard
                    </Link>

                    <div style={{ width: '1px', height: '20px', background: 'rgba(255,255,255,0.08)' }} />

                    <div style={{ flex: 1 }}>
                        <h1 style={{ fontSize: '0.95rem', fontWeight: '700', color: '#f1f5f9' }}>{project?.title}</h1>
                        {project?.description && (
                            <p style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '0.05rem' }}>{project.description}</p>
                        )}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        {COLUMNS.map(col => {
                            const count = tasks.filter(t => t.status === col.id).length;
                            return (
                                <div key={col.id} style={{
                                    display: 'flex', alignItems: 'center', gap: '0.3rem',
                                    padding: '0.25rem 0.6rem', borderRadius: '999px',
                                    background: col.bg, border: `1px solid ${col.border}`,
                                    fontSize: '0.7rem', color: col.color, fontWeight: '700'
                                }}>
                                    {col.emoji} {count}
                                </div>
                            );
                        })}
                    </div>

                    <div style={{
                        display: 'flex', alignItems: 'center', gap: '0.5rem',
                        padding: '0.25rem 0.5rem', cursor: 'pointer',
                        borderRadius: '8px',
                    }} onClick={() => signOut({ callbackUrl: '/login' })}>
                        <div style={{
                            width: '28px', height: '28px', borderRadius: '50%',
                            background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontSize: '0.65rem', fontWeight: '700', color: '#fff'
                        }}>
                            {getInitials(session?.user?.name)}
                        </div>
                    </div>
                </div>
            </nav>

            {/* Board */}
            <div style={{
                flex: 1,
                padding: '1.5rem',
                display: 'flex',
                gap: '1.25rem',
                overflowX: 'auto',
                alignItems: 'flex-start',
            }}>
                {COLUMNS.map(col => {
                    const colTasks = tasks.filter(t => t.status === col.id);
                    const isDragOver = dragOverCol === col.id;

                    return (
                        <div
                            key={col.id}
                            onDragOver={(e) => onDragOver(e, col.id)}
                            onDragLeave={onDragLeave}
                            onDrop={(e) => onDrop(e, col.id)}
                            style={{
                                flex: '0 0 330px',
                                background: isDragOver
                                    ? col.bg.replace('0.08', '0.15')
                                    : 'rgba(26,31,46,0.6)',
                                border: `1px solid ${isDragOver ? col.color : 'rgba(255,255,255,0.06)'}`,
                                borderRadius: '14px',
                                display: 'flex',
                                flexDirection: 'column',
                                transition: 'all 0.2s',
                                backdropFilter: 'blur(12px)',
                                maxHeight: 'calc(100vh - 120px)',
                            }}
                        >
                            {/* Column header */}
                            <div style={{
                                padding: '1rem 1rem 0.75rem',
                                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                                borderBottom: `1px solid rgba(255,255,255,0.05)`,
                                flexShrink: 0
                            }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    <span style={{ fontSize: '0.9rem' }}>{col.emoji}</span>
                                    <span style={{ fontSize: '0.85rem', fontWeight: '700', color: '#f1f5f9' }}>{col.label}</span>
                                </div>
                                <div style={{
                                    minWidth: '22px', height: '22px', borderRadius: '6px',
                                    background: col.bg, border: `1px solid ${col.border}`,
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    fontSize: '0.7rem', fontWeight: '800', color: col.color
                                }}>
                                    {colTasks.length}
                                </div>
                            </div>

                            {/* Tasks list */}
                            <div style={{
                                flex: 1, overflowY: 'auto',
                                padding: '0.75rem',
                                display: 'flex', flexDirection: 'column', gap: '0.625rem'
                            }}>
                                {colTasks.map(task => (
                                    <TaskCard
                                        key={task.id}
                                        task={task}
                                        colColor={col.color}
                                        onDragStart={onDragStart}
                                        onClick={() => openTask(task)}
                                        onDelete={() => deleteTask(task.id)}
                                    />
                                ))}

                                {colTasks.length === 0 && (
                                    <div style={{
                                        textAlign: 'center', padding: '2rem 1rem',
                                        color: '#374151',
                                        fontSize: '0.8rem',
                                        border: `2px dashed rgba(255,255,255,0.04)`,
                                        borderRadius: '10px',
                                    }}>
                                        Drop tasks here
                                    </div>
                                )}
                            </div>

                            {/* Add task button */}
                            <div style={{ padding: '0.75rem', flexShrink: 0, borderTop: '1px solid rgba(255,255,255,0.04)' }}>
                                <button
                                    className="btn btn-ghost"
                                    style={{
                                        width: '100%', color: '#4b5563', fontSize: '0.8rem',
                                        border: '1px dashed rgba(255,255,255,0.08)',
                                        borderRadius: '8px', padding: '0.5rem',
                                    }}
                                    onClick={() => { setShowAddTask(col.id); setNewTaskTitle(''); setNewTaskDesc(''); setNewTaskAssignee(''); }}
                                    onMouseEnter={e => { e.currentTarget.style.color = col.color; e.currentTarget.style.borderColor = col.border; }}
                                    onMouseLeave={e => { e.currentTarget.style.color = '#4b5563'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)'; }}
                                >
                                    + Add task
                                </button>
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Task Detail Modal */}
            {selectedTask && (
                <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setSelectedTask(null)}>
                    <div className="modal modal-wide" style={{ display: 'flex', flexDirection: 'column', maxHeight: '85vh' }}>
                        <div className="modal-header" style={{ flexShrink: 0 }}>
                            <div style={{ flex: 1, minWidth: 0 }}>
                                {taskEditMode ? (
                                    <input
                                        className="input"
                                        value={editTitle}
                                        onChange={e => setEditTitle(e.target.value)}
                                        style={{ fontSize: '1rem', fontWeight: '700' }}
                                        autoFocus
                                    />
                                ) : (
                                    <h2 style={{ fontSize: '1.05rem', fontWeight: '700', color: '#f1f5f9', lineHeight: 1.3 }}>
                                        {selectedTask.title}
                                    </h2>
                                )}
                                {/* Status selector */}
                                <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.6rem', flexWrap: 'wrap' }}>
                                    {COLUMNS.map(col => (
                                        <button key={col.id} onClick={() => changeTaskStatus(selectedTask.id, col.id)} style={{
                                            padding: '0.2rem 0.6rem', borderRadius: '999px', fontSize: '0.68rem',
                                            fontWeight: '700', cursor: 'pointer', border: 'none',
                                            background: selectedTask.status === col.id ? col.bg : 'transparent',
                                            color: selectedTask.status === col.id ? col.color : '#64748b',
                                            border: selectedTask.status === col.id ? `1px solid ${col.border}` : '1px solid transparent',
                                            transition: 'all 0.15s',
                                        }}>
                                            {col.emoji} {col.label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div style={{ display: 'flex', gap: '0.4rem', flexShrink: 0 }}>
                                {!taskEditMode ? (
                                    <button className="btn btn-outline" style={{ fontSize: '0.8rem', padding: '0.35rem 0.75rem' }}
                                        onClick={() => setTaskEditMode(true)}>✏️ Edit</button>
                                ) : (
                                    <>
                                        <button className="btn btn-outline" style={{ fontSize: '0.8rem', padding: '0.35rem 0.75rem' }}
                                            onClick={() => setTaskEditMode(false)}>Cancel</button>
                                        <button className="btn btn-primary" style={{ fontSize: '0.8rem', padding: '0.35rem 0.75rem' }}
                                            onClick={saveTask} disabled={savingTask}>
                                            {savingTask ? '⏳' : '✓ Save'}
                                        </button>
                                    </>
                                )}
                                <button className="btn btn-danger" style={{ fontSize: '0.8rem', padding: '0.35rem 0.75rem' }}
                                    onClick={() => deleteTask(selectedTask.id)}>🗑️</button>
                                <button className="btn btn-ghost" style={{ padding: '0.35rem', fontSize: '1.1rem' }}
                                    onClick={() => setSelectedTask(null)}>✕</button>
                            </div>
                        </div>

                        <div style={{ flex: 1, overflowY: 'auto', display: 'flex', gap: 0, minHeight: 0 }}>
                            {/* Left: Description + Assignee */}
                            <div style={{ flex: 1, padding: '1.25rem', borderRight: '1px solid rgba(255,255,255,0.06)' }}>
                                <div className="form-group">
                                    <label className="label">Description</label>
                                    {taskEditMode ? (
                                        <textarea
                                            className="input"
                                            value={editDesc}
                                            onChange={e => setEditDesc(e.target.value)}
                                            placeholder="Add a description..."
                                            rows={4}
                                            style={{ minHeight: '100px' }}
                                        />
                                    ) : (
                                        <p style={{
                                            color: selectedTask.description ? '#94a3b8' : '#374151',
                                            fontSize: '0.875rem', lineHeight: 1.6,
                                            fontStyle: selectedTask.description ? 'normal' : 'italic'
                                        }}>
                                            {selectedTask.description || 'No description. Click Edit to add one.'}
                                        </p>
                                    )}
                                </div>

                                <div className="form-group" style={{ marginTop: '1rem' }}>
                                    <label className="label">Assignee</label>
                                    {taskEditMode ? (
                                        <input
                                            className="input"
                                            value={editAssignee}
                                            onChange={e => setEditAssignee(e.target.value)}
                                            placeholder="Assignee user ID (or leave blank)"
                                        />
                                    ) : (
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                            {selectedTask.assignee ? (
                                                <>
                                                    <div style={{
                                                        width: '28px', height: '28px', borderRadius: '50%',
                                                        background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                                                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                        fontSize: '0.65rem', fontWeight: '700', color: '#fff', flexShrink: 0
                                                    }}>
                                                        {getInitials(selectedTask.assignee.name)}
                                                    </div>
                                                    <span style={{ fontSize: '0.875rem', color: '#f1f5f9' }}>{selectedTask.assignee.name}</span>
                                                </>
                                            ) : (
                                                <span style={{ fontSize: '0.875rem', color: '#374151', fontStyle: 'italic' }}>Unassigned</span>
                                            )}
                                        </div>
                                    )}
                                </div>

                                <div style={{ marginTop: '1.5rem' }}>
                                    <p style={{ fontSize: '0.7rem', color: '#374151' }}>
                                        Created {new Date(selectedTask.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
                                    </p>
                                </div>
                            </div>

                            {/* Right: Comments */}
                            <div style={{ width: '300px', flexShrink: 0, display: 'flex', flexDirection: 'column' }}>
                                <div style={{ padding: '1rem 1.25rem 0.5rem', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                                    <span style={{ fontSize: '0.8rem', fontWeight: '700', color: '#94a3b8' }}>
                                        💬 Comments ({selectedTask.comments?.length || 0})
                                    </span>
                                </div>
                                <div style={{ flex: 1, overflowY: 'auto', padding: '0.75rem 1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                                    {(selectedTask.comments || []).length === 0 ? (
                                        <p style={{ fontSize: '0.8rem', color: '#374151', textAlign: 'center', marginTop: '1rem', fontStyle: 'italic' }}>
                                            No comments yet. Be the first!
                                        </p>
                                    ) : (
                                        (selectedTask.comments || []).map(comment => (
                                            <div key={comment.id} style={{
                                                background: 'rgba(255,255,255,0.03)',
                                                border: '1px solid rgba(255,255,255,0.06)',
                                                borderRadius: '10px',
                                                padding: '0.75rem',
                                            }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.4rem' }}>
                                                    <div style={{
                                                        width: '22px', height: '22px', borderRadius: '50%',
                                                        background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                                                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                        fontSize: '0.55rem', fontWeight: '700', color: '#fff', flexShrink: 0
                                                    }}>
                                                        {getInitials(comment.user?.name)}
                                                    </div>
                                                    <span style={{ fontSize: '0.75rem', fontWeight: '600', color: '#94a3b8' }}>{comment.user?.name}</span>
                                                    <span style={{ fontSize: '0.65rem', color: '#374151', marginLeft: 'auto' }}>
                                                        {new Date(comment.createdAt).toLocaleDateString()}
                                                    </span>
                                                </div>
                                                <p style={{ fontSize: '0.82rem', color: '#cbd5e1', lineHeight: 1.5 }}>{comment.content}</p>
                                            </div>
                                        ))
                                    )}
                                </div>
                                {/* Comment input */}
                                <form onSubmit={addComment} style={{ padding: '0.75rem 1rem', borderTop: '1px solid rgba(255,255,255,0.05)', flexShrink: 0 }}>
                                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                                        <input
                                            className="input"
                                            value={newComment}
                                            onChange={e => setNewComment(e.target.value)}
                                            placeholder="Add a comment..."
                                            style={{ fontSize: '0.82rem', height: '2.2rem' }}
                                        />
                                        <button type="submit" className="btn btn-primary"
                                            disabled={sendingComment || !newComment.trim()}
                                            style={{ padding: '0 0.75rem', height: '2.2rem', fontSize: '0.8rem', flexShrink: 0 }}>
                                            {sendingComment ? '⏳' : '→'}
                                        </button>
                                    </div>
                                </form>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Add Task Modal */}
            {showAddTask && (
                <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && setShowAddTask(null)}>
                    <div className="modal">
                        <div className="modal-header">
                            <div>
                                <h2 style={{ fontSize: '1.05rem', fontWeight: '700', color: '#f1f5f9' }}>Add New Task</h2>
                                <p style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '0.2rem' }}>
                                    Adding to: {COLUMNS.find(c => c.id === showAddTask)?.label}
                                </p>
                            </div>
                            <button className="btn btn-ghost" onClick={() => setShowAddTask(null)} style={{ padding: '0.3rem', fontSize: '1.1rem' }}>✕</button>
                        </div>
                        <form onSubmit={createTask}>
                            <div className="modal-body">
                                <div className="form-group">
                                    <label className="label">Task Title *</label>
                                    <input
                                        className="input"
                                        placeholder="What needs to be done?"
                                        value={newTaskTitle}
                                        onChange={(e) => setNewTaskTitle(e.target.value)}
                                        required
                                        autoFocus
                                    />
                                </div>
                                <div className="form-group">
                                    <label className="label">Description</label>
                                    <textarea
                                        className="input"
                                        placeholder="Add more details... (optional)"
                                        value={newTaskDesc}
                                        onChange={(e) => setNewTaskDesc(e.target.value)}
                                        rows={3}
                                        style={{ minHeight: '70px' }}
                                    />
                                </div>
                            </div>
                            <div className="modal-footer">
                                <button type="button" className="btn btn-outline" onClick={() => setShowAddTask(null)}>Cancel</button>
                                <button type="submit" className="btn btn-primary" disabled={addingTask}>
                                    {addingTask ? '⏳ Adding...' : '+ Add Task'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Toast Notifications */}
            <div style={{ position: 'fixed', bottom: '1.5rem', right: '1.5rem', zIndex: 9999, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {notifications.map(n => (
                    <div key={n.id} className="toast" style={{
                        display: 'flex', alignItems: 'center', gap: '0.75rem',
                        borderLeft: `3px solid ${n.type === 'success' ? '#10b981' : '#6366f1'}`
                    }}>
                        <span style={{ fontSize: '1rem' }}>{n.type === 'success' ? '✅' : '💡'}</span>
                        <span style={{ fontSize: '0.85rem', color: '#f1f5f9' }}>{n.message}</span>
                    </div>
                ))}
            </div>
        </div>
    );
}

function TaskCard({ task, colColor, onDragStart, onClick, onDelete }) {
    const commentCount = task.comments?.length || 0;

    return (
        <div
            draggable
            onDragStart={(e) => onDragStart(e, task.id)}
            onClick={onClick}
            style={{
                background: 'rgba(35,41,64,0.7)',
                border: '1px solid rgba(255,255,255,0.06)',
                borderRadius: '10px',
                padding: '0.875rem',
                cursor: 'grab',
                transition: 'all 0.15s',
                position: 'relative',
                borderLeft: `3px solid ${colColor}`,
            }}
            onMouseEnter={e => {
                e.currentTarget.style.background = 'rgba(35,41,64,0.95)';
                e.currentTarget.style.borderColor = `${colColor}4d`;
                e.currentTarget.style.transform = 'translateY(-1px)';
                e.currentTarget.style.boxShadow = `0 4px 16px rgba(0,0,0,0.3)`;
            }}
            onMouseLeave={e => {
                e.currentTarget.style.background = 'rgba(35,41,64,0.7)';
                e.currentTarget.style.borderColor = 'rgba(255,255,255,0.06)';
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = 'none';
            }}
        >
            <p style={{ fontSize: '0.875rem', fontWeight: '500', color: '#f1f5f9', lineHeight: 1.4, marginBottom: task.description ? '0.4rem' : 0 }}>
                {task.title}
            </p>
            {task.description && (
                <p style={{
                    fontSize: '0.75rem', color: '#64748b', lineHeight: 1.4,
                    overflow: 'hidden', display: '-webkit-box',
                    WebkitLineClamp: 2, WebkitBoxOrient: 'vertical'
                }}>
                    {task.description}
                </p>
            )}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '0.625rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    {task.assignee && (
                        <div title={task.assignee.name} style={{
                            width: '20px', height: '20px', borderRadius: '50%',
                            background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontSize: '0.5rem', fontWeight: '700', color: '#fff'
                        }}>
                            {task.assignee.name?.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)}
                        </div>
                    )}
                    {commentCount > 0 && (
                        <span style={{ fontSize: '0.65rem', color: '#64748b', display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                            💬 {commentCount}
                        </span>
                    )}
                </div>
                <span style={{ fontSize: '0.65rem', color: '#374151' }}>
                    {new Date(task.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </span>
            </div>
        </div>
    );
}
