import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin, logAudit } from "@/lib/auth";
import { getStoreSettings } from "@/lib/settings";

export async function PATCH(request: Request) {
  const auth = await requireAdmin();
  if (auth.errorStatus || !auth.user) {
    return NextResponse.json({ error: auth.errorMessage }, { status: auth.errorStatus || 403 });
  }

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const allowedKeys = [
      "storeName",
      "shortName",
      "tagline",
      "address",
      "phonePrimary",
      "phoneSecondary",
      "email",
      "deliveryFeeDhaka",
      "deliveryFeeSuburb",
      "deliveryFeeOutside",
      "freeDeliveryThreshold",
      "mirpurPickupFee",
      "mirpurAreas",
      "enableVisa",
      "enableMastercard",
      "enableBanglaQr",
      "enableCod",
      "banglaQrImageUrl",
      "banglaQrAccountLabel",
      "usedCodMinPercent",
      "usedCodMaxPercent",
      "usedCodDefaultPercent",
      "autoApproveUsedListings",
    ];

    for (const key of allowedKeys) {
      if (body[key] === undefined) continue;
      const val =
        key === "mirpurAreas" && Array.isArray(body[key])
          ? JSON.stringify(body[key])
          : String(body[key]);
      await prisma.siteSetting.upsert({
        where: { key },
        update: { value: val },
        create: { key, value: val },
      });
    }

    await logAudit({
      actor: auth.user,
      action: "UPDATE_SETTINGS",
      entityType: "SiteSetting",
      details: "Updated store, delivery & payment gateway settings",
    });

    const settings = await getStoreSettings();
    return NextResponse.json({ settings });
  } catch (err) {
    console.error("PATCH /api/admin/settings error:", err);
    return NextResponse.json({ error: "Failed to save settings" }, { status: 500 });
  }
}
