import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";

const serviceSchema = z.object({
  customerName: z.string().min(2).max(100),
  phone: z.string().min(6).max(25),
  serviceMode: z.enum(["HOME_REPAIR", "MIRPUR_PICKUP", "SHOWROOM_DROP"]),
  applianceType: z.string().min(2).max(80),
  brandName: z.string().max(80).optional().default(""),
  modelInfo: z.string().max(120).optional().default(""),
  issueDescription: z.string().min(5).max(1500),
  mirpurArea: z.string().max(100).optional().default(""),
  address: z.string().min(5).max(300),
  preferredDate: z.string().min(4).max(30),
  preferredSlot: z.string().min(2).max(60),
});

export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams;
    const ticket = sp.get("ticket")?.trim();
    const phone = sp.get("phone")?.trim();

    if (ticket && phone) {
      const cleanPhone = phone.replace(/[^0-9]/g, "");
      const found = await prisma.serviceRequest.findUnique({
        where: { ticketNumber: ticket.toUpperCase() },
      });
      if (!found || !found.phone.replace(/[^0-9]/g, "").endsWith(cleanPhone.slice(-8))) {
        return NextResponse.json({ error: "No matching repair ticket found" }, { status: 404 });
      }
      return NextResponse.json({ service: found });
    }

    const session = await getSessionUser();
    if (!session || (session.role !== "ADMIN" && session.role !== "MANAGER")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const services = await prisma.serviceRequest.findMany({
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ services });
  } catch (err) {
    console.error("GET /api/services error:", err);
    return NextResponse.json({ error: "Failed to load service requests" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = serviceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Please complete all required repair booking details" }, { status: 400 });
    }

    const d = parsed.data;
    const ticketNumber = `SRV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

    const service = await prisma.serviceRequest.create({
      data: {
        ticketNumber,
        customerName: d.customerName.trim(),
        phone: d.phone.trim(),
        serviceMode: d.serviceMode,
        applianceType: d.applianceType.trim(),
        brandName: d.brandName.trim(),
        modelInfo: d.modelInfo.trim(),
        issueDescription: d.issueDescription.trim(),
        mirpurArea: d.mirpurArea.trim(),
        address: d.address.trim(),
        preferredDate: d.preferredDate,
        preferredSlot: d.preferredSlot,
        status: "PENDING",
      },
    });

    return NextResponse.json({ service }, { status: 201 });
  } catch (err) {
    console.error("POST /api/services error:", err);
    return NextResponse.json({ error: "Failed to book repair service" }, { status: 500 });
  }
}
