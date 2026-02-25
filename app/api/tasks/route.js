import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET(req) {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

    try {
        const { searchParams } = new URL(req.url);
        const projectId = searchParams.get("projectId");
        if (!projectId) {
            return NextResponse.json({ message: "projectId required" }, { status: 400 });
        }

        const project = await prisma.project.findUnique({
            where: { id: projectId },
            select: { ownerId: true },
        });
        if (!project || project.ownerId !== session.user.id) {
            return NextResponse.json({ message: "Forbidden" }, { status: 403 });
        }

        const tasks = await prisma.task.findMany({
            where: { projectId },
            include: {
                assignee: { select: { id: true, name: true, email: true } },
                comments: {
                    include: { user: { select: { id: true, name: true } } },
                    orderBy: { createdAt: "asc" }
                }
            },
            orderBy: [{ position: "asc" }, { createdAt: "asc" }],
        });
        return NextResponse.json(tasks);
    } catch (error) {
        return NextResponse.json({ message: "Internal Error" }, { status: 500 });
    }
}

export async function POST(req) {
    const session = await getServerSession(authOptions);
    if (!session) {
        return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    try {
        const { title, description, projectId, status, assigneeId } = await req.json();

        const task = await prisma.task.create({
            data: {
                title,
                description,
                projectId,
                status: status || 'TODO',
                assigneeId: assigneeId || null,
            },
            include: {
                assignee: { select: { id: true, name: true, email: true } },
                comments: true
            }
        });

        // Emit real-time event
        if (global._io) {
            global._io.to(`project-${projectId}`).emit('task-created', task);
        }

        return NextResponse.json(task, { status: 201 });
    } catch (error) {
        return NextResponse.json({ message: "Internal Error" }, { status: 500 });
    }
}

export async function PUT(req) {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

    try {
        const { id, ...data } = await req.json();

        const task = await prisma.task.update({
            where: { id },
            data: data,
            include: {
                assignee: { select: { id: true, name: true, email: true } },
                comments: {
                    include: { user: { select: { id: true, name: true } } }
                }
            }
        });

        // Emit real-time event to all clients in the project room
        if (global._io) {
            global._io.to(`project-${task.projectId}`).emit('task-updated', task);
        }

        return NextResponse.json(task);
    } catch (error) {
        return NextResponse.json({ message: "Internal Error" }, { status: 500 });
    }
}

export async function DELETE(req) {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

    try {
        const { searchParams } = new URL(req.url);
        const id = searchParams.get("id");
        if (!id) return NextResponse.json({ message: "id required" }, { status: 400 });

        const task = await prisma.task.findUnique({ where: { id } });
        if (!task) return NextResponse.json({ message: "Not found" }, { status: 404 });

        await prisma.comment.deleteMany({ where: { taskId: id } });
        await prisma.task.delete({ where: { id } });

        if (global._io) {
            global._io.to(`project-${task.projectId}`).emit('task-deleted', { id, projectId: task.projectId });
        }

        return NextResponse.json({ message: "Deleted" });
    } catch (error) {
        return NextResponse.json({ message: "Internal Error" }, { status: 500 });
    }
}
