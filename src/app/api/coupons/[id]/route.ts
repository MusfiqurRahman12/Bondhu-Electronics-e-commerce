import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireStaff } from "@/lib/auth";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireStaff("canManageCoupons");
  if (auth.errorStatus) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }
  const { id } = await context.params;
  const body = await request.json();
  const coupon = await prisma.coupon.update({
    where: { id },
    data: { isActive: Boolean(body.isActive) },
  });
  return NextResponse.json({ coupon });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireStaff("canManageCoupons");
  if (auth.errorStatus) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus });
  }
  const { id } = await context.params;
  await prisma.coupon.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
