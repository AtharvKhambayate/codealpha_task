import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET(req, { params }) {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

    try {
        const project = await prisma.project.findUnique({
            where: { id: params.id },
            include: {
                tasks: {
                    include: {
                        assignee: { select: { id: true, name: true, email: true } },
                        comments: {
                            include: {
                                user: { select: { id: true, name: true } }
                            },
                            orderBy: { createdAt: "asc" }
                        }
                    },
                    orderBy: [{ position: "asc" }, { createdAt: "asc" }]
                },
                owner: { select: { id: true, name: true, email: true } }
            }
        });

        if (!project) {
            return NextResponse.json({ message: "Not found" }, { status: 404 });
        }

        if (project.ownerId !== session.user.id) {
            return NextResponse.json({ message: "Forbidden" }, { status: 403 });
        }

        return NextResponse.json(project);
    } catch (error) {
        return NextResponse.json({ message: "Internal Error" }, { status: 500 });
    }
}

export async function PUT(req, { params }) {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

    try {
        const project = await prisma.project.findUnique({ where: { id: params.id } });
        if (!project || project.ownerId !== session.user.id) {
            return NextResponse.json({ message: "Forbidden" }, { status: 403 });
        }

        const { title, description } = await req.json();
        const updated = await prisma.project.update({
            where: { id: params.id },
            data: { title, description }
        });

        return NextResponse.json(updated);
    } catch (error) {
        return NextResponse.json({ message: "Internal Error" }, { status: 500 });
    }
}

export async function DELETE(req, { params }) {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

    try {
        const project = await prisma.project.findUnique({ where: { id: params.id } });
        if (!project || project.ownerId !== session.user.id) {
            return NextResponse.json({ message: "Forbidden" }, { status: 403 });
        }

        // Delete in cascade order
        const tasks = await prisma.task.findMany({ where: { projectId: params.id }, select: { id: true } });
        await prisma.comment.deleteMany({ where: { taskId: { in: tasks.map(t => t.id) } } });
        await prisma.task.deleteMany({ where: { projectId: params.id } });
        await prisma.project.delete({ where: { id: params.id } });

        return NextResponse.json({ message: "Deleted" });
    } catch (error) {
        return NextResponse.json({ message: "Internal Error" }, { status: 500 });
    }
}
