import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function DELETE(req, { params }) {
    const session = await getServerSession(authOptions);
    const { id } = params;

    if (!session) {
        return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    try {
        const task = await prisma.task.findUnique({
            where: { id },
            include: { project: { select: { ownerId: true } } },
        });

        if (!task) {
            return NextResponse.json({ message: "Task not found" }, { status: 404 });
        }
        if (task.project.ownerId !== session.user.id) {
            return NextResponse.json({ message: "Forbidden" }, { status: 403 });
        }

        await prisma.task.delete({ where: { id } });
        return NextResponse.json({ message: "Task deleted" });
    } catch (error) {
        return NextResponse.json({ message: "Internal Error" }, { status: 500 });
    }
}
