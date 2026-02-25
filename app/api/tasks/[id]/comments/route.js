import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET(req, { params }) {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

    try {
        const comments = await prisma.comment.findMany({
            where: { taskId: params.id },
            include: {
                user: { select: { id: true, name: true, email: true } }
            },
            orderBy: { createdAt: "asc" }
        });
        return NextResponse.json(comments);
    } catch (error) {
        return NextResponse.json({ message: "Internal Error" }, { status: 500 });
    }
}

export async function POST(req, { params }) {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ message: "Unauthorized" }, { status: 401 });

    try {
        const { content } = await req.json();

        if (!content?.trim()) {
            return NextResponse.json({ message: "Content is required" }, { status: 400 });
        }

        const comment = await prisma.comment.create({
            data: {
                content: content.trim(),
                taskId: params.id,
                userId: session.user.id,
            },
            include: {
                user: { select: { id: true, name: true, email: true } }
            }
        });

        return NextResponse.json(comment, { status: 201 });
    } catch (error) {
        return NextResponse.json({ message: "Internal Error" }, { status: 500 });
    }
}
