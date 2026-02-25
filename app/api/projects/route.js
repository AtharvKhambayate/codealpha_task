import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET(req) {
    const session = await getServerSession(authOptions);

    if (!session) {
        return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    try {
        const projects = await prisma.project.findMany({
            where: { ownerId: session.user.id },
            include: {
                _count: { select: { tasks: true } },
                tasks: { select: { status: true } }
            },
            orderBy: { updatedAt: 'desc' }
        });
        return NextResponse.json(projects);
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
        const { title, description } = await req.json();

        if (!title) {
            return NextResponse.json({ message: "Title is required" }, { status: 400 });
        }

        const project = await prisma.project.create({
            data: {
                title,
                description,
                ownerId: session.user.id,
            }
        });

        return NextResponse.json(project, { status: 201 });
    } catch (error) {
        return NextResponse.json({ message: "Internal Error" }, { status: 500 });
    }
}
