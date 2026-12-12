import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { getStoreSettings } from "@/lib/settings";
import { initiateGatewayPayment } from "@/lib/sslcommerz";
import { deductOrderStock } from "@/lib/orderStock";
import { expireOverdueUsedListings } from "@/lib/secondHand";

const createOrderSchema = z.object({
  customerName: z.string().min(2).max(100),
  customerPhone: z.string().min(6).max(25),
  customerEmail: z.string().email().optional().or(z.literal("")),
  division: z.string().default("Dhaka"),
  district: z.string().default("Dhaka"),
  area: z.string().min(2).max(100),
  deliveryZone: z.enum(["DHAKA_CITY", "DHAKA_SUBURB", "OUTSIDE_DHAKA"]).default("DHAKA_CITY"),
  address: z.string().min(5).max(300),
  deliveryNote: z.string().max(300).optional().default(""),
  couponCode: z.string().optional().default(""),
  paymentMethod: z.enum(["VISA", "MASTERCARD", "BANGLA_QR", "COD"]),
  advancePercent: z.coerce.number().int().min(10).max(50).optional(),
  advanceMethod: z.enum(["VISA", "MASTERCARD", "BANGLA_QR"]).optional(),
  qrTrxId: z.string().max(80).optional().default(""),
  qrSenderNote: z.string().max(120).optional().default(""),
  items: z
    .array(
      z.object({
        itemType: z.enum(["NEW", "USED"]).default("NEW"),
        productId: z.string().nullable().optional(),
        usedProductId: z.string().nullable().optional(),
        variantId: z.string().nullable().optional(),
        quantity: z.coerce.number().int().min(1).max(50),
      })
    )
    .min(1),
});

export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams;
    const orderNumber = sp.get("orderNumber")?.trim();
    const phone = sp.get("phone")?.trim();
    const tranId = sp.get("tranId")?.trim();

    if (tranId) {
      const order = await prisma.order.findUnique({
        where: { tranId },
        include: { items: true },
      });
      if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
      return NextResponse.json({ order });
    }

    if (orderNumber && phone) {
      const cleanPhone = phone.replace(/[^0-9]/g, "");
      const order = await prisma.order.findUnique({
        where: { orderNumber: orderNumber.toUpperCase() },
        include: { items: true },
      });
      if (!order || !order.customerPhone.replace(/[^0-9]/g, "").endsWith(cleanPhone.slice(-8))) {
        return NextResponse.json({ error: "No matching order found for that Order ID and phone number" }, { status: 404 });
      }
      return NextResponse.json({ order });
    }

    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    if (session.role === "ADMIN" || session.role === "MANAGER") {
      const orders = await prisma.order.findMany({
        orderBy: { createdAt: "desc" },
        include: { items: true },
      });
      return NextResponse.json({ orders });
    }

    const orders = await prisma.order.findMany({
      where: { userId: session.id },
      orderBy: { createdAt: "desc" },
      include: { items: true },
    });
    return NextResponse.json({ orders });
  } catch (err) {
    console.error("GET /api/orders error:", err);
    return NextResponse.json({ error: "Failed to fetch orders" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    await expireOverdueUsedListings();

    const body = await request.json();
    const parsed = createOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Please verify all checkout fields", issues: parsed.error.flatten() }, { status: 400 });
    }

    const d = parsed.data;
    const settings = await getStoreSettings();
    const session = await getSessionUser();

    if (d.paymentMethod === "VISA" && !settings.enableVisa) {
      return NextResponse.json({ error: "Visa payment is currently disabled" }, { status: 400 });
    }
    if (d.paymentMethod === "MASTERCARD" && !settings.enableMastercard) {
      return NextResponse.json({ error: "MasterCard payment is currently disabled" }, { status: 400 });
    }
    if (d.paymentMethod === "BANGLA_QR" && !settings.enableBanglaQr) {
      return NextResponse.json({ error: "Bangla QR payment is currently disabled" }, { status: 400 });
    }
    if (d.paymentMethod === "COD" && !settings.enableCod) {
      return NextResponse.json({ error: "Cash on Delivery is currently disabled" }, { status: 400 });
    }
    if (d.paymentMethod === "BANGLA_QR" && !d.qrTrxId.trim()) {
      return NextResponse.json({ error: "Please enter the Bangla QR Transaction ID (TrxID)" }, { status: 400 });
    }

    const orderLines: Array<{
      itemType: "NEW" | "USED";
      productId: string | null;
      usedProductId: string | null;
      variantId: string | null;
      productName: string;
      variantLabel: string | null;
      imageUrl: string;
      unitPrice: number;
      quantity: number;
      lineTotal: number;
    }> = [];

    let subtotal = 0;
    let usedSubtotal = 0;
    let hasUsedItems = false;

    for (const reqItem of d.items) {
      if (reqItem.itemType === "USED") {
        const usedId = reqItem.usedProductId || reqItem.productId;
        if (!usedId) {
          return NextResponse.json({ error: "Invalid second-hand item reference" }, { status: 400 });
        }
        const used = await prisma.usedProduct.findUnique({
          where: { id: usedId },
          include: { images: { orderBy: { sortOrder: "asc" } } },
        });
        if (!used || used.status !== "ACTIVE" || (used.expiresAt && used.expiresAt <= new Date())) {
          return NextResponse.json({ error: "A selected second-hand item is no longer available" }, { status: 400 });
        }
        if (used.stock < reqItem.quantity) {
          return NextResponse.json(
            { error: `Only ${used.stock} unit(s) available for ${used.productName}` },
            { status: 400 }
          );
        }

        hasUsedItems = true;
        const lineTotal = used.askingPrice * reqItem.quantity;
        subtotal += lineTotal;
        usedSubtotal += lineTotal;

        orderLines.push({
          itemType: "USED",
          productId: null,
          usedProductId: used.id,
          variantId: null,
          productName: used.productName,
          variantLabel: `Used (${used.conditionGrade}) • ${used.modelName}`,
          imageUrl: used.images[0]?.url || "/images/products/ac-gree.svg",
          unitPrice: used.askingPrice,
          quantity: reqItem.quantity,
          lineTotal,
        });
        continue;
      }

      if (!reqItem.productId) {
        return NextResponse.json({ error: "Invalid product reference" }, { status: 400 });
      }

      const product = await prisma.product.findUnique({
        where: { id: reqItem.productId },
        include: {
          images: { orderBy: { sortOrder: "asc" } },
          variants: true,
        },
      });
      if (!product || !product.isActive || product.isArchived) {
        return NextResponse.json({ error: "One of the selected products is no longer available" }, { status: 400 });
      }

      let unitPrice = product.price;
      let variantLabel: string | null = null;
      let availableStock = product.stock;
      let variantId: string | null = null;
      let imageUrl = product.images[0]?.url || "/images/products/ac-gree.svg";

      if (reqItem.variantId) {
        const variant = product.variants.find((v) => v.id === reqItem.variantId && v.isActive);
        if (!variant) {
          return NextResponse.json({ error: `Selected variation for ${product.name} is unavailable` }, { status: 400 });
        }
        variantId = variant.id;
        unitPrice = variant.price;
        variantLabel = `${variant.attributeName}: ${variant.label}`;
        availableStock = variant.stock;
        if (variant.imageUrl) imageUrl = variant.imageUrl;
      }

      if (availableStock < reqItem.quantity) {
        return NextResponse.json(
          { error: `Insufficient stock for ${product.name}${variantLabel ? ` (${variantLabel})` : ""}` },
          { status: 400 }
        );
      }

      const lineTotal = unitPrice * reqItem.quantity;
      subtotal += lineTotal;

      orderLines.push({
        itemType: "NEW",
        productId: product.id,
        usedProductId: null,
        variantId,
        productName: product.name,
        variantLabel,
        imageUrl,
        unitPrice,
        quantity: reqItem.quantity,
        lineTotal,
      });
    }

    // Coupon discount
    let discountAmount = 0;
    let appliedCouponCode: string | null = null;
    if (d.couponCode.trim()) {
      const coupon = await prisma.coupon.findUnique({
        where: { code: d.couponCode.trim().toUpperCase() },
      });
      if (coupon && coupon.isActive && subtotal >= coupon.minOrderAmount) {
        discountAmount =
          coupon.discountType === "PERCENT"
            ? Math.round((subtotal * coupon.discountValue) / 100)
            : coupon.discountValue;
        if (coupon.maxDiscount && discountAmount > coupon.maxDiscount) {
          discountAmount = coupon.maxDiscount;
        }
        discountAmount = Math.min(discountAmount, subtotal);
        appliedCouponCode = coupon.code;
      }
    }

    // Delivery fee
    let deliveryFee = settings.deliveryFeeDhaka;
    if (d.deliveryZone === "DHAKA_SUBURB") deliveryFee = settings.deliveryFeeSuburb;
    else if (d.deliveryZone === "OUTSIDE_DHAKA") deliveryFee = settings.deliveryFeeOutside;
    if (subtotal >= settings.freeDeliveryThreshold && d.deliveryZone === "DHAKA_CITY") {
      deliveryFee = 0;
    }

    const totalAmount = Math.max(0, subtotal - discountAmount + deliveryFee);

    // Partial advance calculation for Second-Hand Cash on Delivery (10% - 50%)
    let advancePercent: number | null = null;
    let advanceMethod: "VISA" | "MASTERCARD" | "BANGLA_QR" | null = null;
    let paidAmount = totalAmount;
    let dueOnDelivery = 0;

    if (d.paymentMethod === "COD") {
      if (hasUsedItems) {
        const minPct = Math.max(10, settings.usedCodMinPercent);
        const maxPct = Math.min(50, settings.usedCodMaxPercent);
        const pct = d.advancePercent ?? settings.usedCodDefaultPercent;
        if (pct < minPct || pct > maxPct) {
          return NextResponse.json(
            { error: `Second-hand Cash on Delivery requires ${minPct}% to ${maxPct}% advance deposit` },
            { status: 400 }
          );
        }
        if (!d.advanceMethod) {
          return NextResponse.json(
            { error: "Select VISA, MasterCard, or Bangla QR to pay the partial advance deposit" },
            { status: 400 }
          );
        }
        if (d.advanceMethod === "BANGLA_QR" && !d.qrTrxId.trim()) {
          return NextResponse.json(
            { error: "Please enter the Bangla QR Transaction ID (TrxID) for your advance deposit" },
            { status: 400 }
          );
        }
        advancePercent = pct;
        advanceMethod = d.advanceMethod;
        paidAmount = Math.min(totalAmount, Math.max(100, Math.round((usedSubtotal * pct) / 100)));
        dueOnDelivery = Math.max(0, totalAmount - paidAmount);
      } else {
        paidAmount = 0;
        dueOnDelivery = totalAmount;
      }
    }

    const rand = Math.floor(1000 + Math.random() * 9000);
    const orderNumber = `BRE-${new Date().getFullYear()}-${rand}`;
    const tranId = `TXN_${Date.now()}_${rand}`;

    const isDirectQr =
      d.paymentMethod === "BANGLA_QR" || (d.paymentMethod === "COD" && advanceMethod === "BANGLA_QR");
    const isCardGateway =
      d.paymentMethod === "VISA" ||
      d.paymentMethod === "MASTERCARD" ||
      (d.paymentMethod === "COD" && (advanceMethod === "VISA" || advanceMethod === "MASTERCARD"));

    const initialPaymentStatus = isDirectQr ? "PENDING_VERIFICATION" : "PENDING";

    const order = await prisma.order.create({
      data: {
        orderNumber,
        userId: session?.id ?? null,
        customerName: d.customerName.trim(),
        customerPhone: d.customerPhone.trim(),
        customerEmail: d.customerEmail?.trim() || "",
        division: d.division,
        district: d.district,
        area: d.area.trim(),
        address: d.address.trim(),
        deliveryNote: d.deliveryNote.trim(),
        subtotal,
        discountAmount,
        deliveryFee,
        totalAmount,
        couponCode: appliedCouponCode,
        paymentMethod: d.paymentMethod,
        paymentStatus: initialPaymentStatus,
        orderStatus: "PENDING",
        hasUsedItems,
        advancePercent,
        paidAmount,
        dueOnDelivery,
        advanceMethod,
        tranId,
        qrTrxId: isDirectQr ? d.qrTrxId.trim() : null,
        qrSenderNote: isDirectQr ? d.qrSenderNote.trim() : null,
        items: {
          create: orderLines,
        },
      },
      include: { items: true },
    });

    // Reserve stock immediately for QR / 0-advance COD
    if (!isCardGateway) {
      await deductOrderStock(orderLines);
    }

    const gatewayMethod: "VISA" | "MASTERCARD" | "BANGLA_QR" | "COD" =
      advanceMethod ?? d.paymentMethod;
    const gatewayAmount = isCardGateway ? paidAmount : totalAmount;

    const paymentInit = await initiateGatewayPayment({
      tranId,
      orderNumber,
      totalAmount: gatewayAmount,
      customerName: order.customerName,
      customerEmail: order.customerEmail,
      customerPhone: order.customerPhone,
      address: order.address,
      area: order.area,
      district: order.district,
      paymentMethod: gatewayMethod,
    });

    return NextResponse.json(
      {
        order,
        paymentMode: paymentInit.mode,
        gatewayUrl: paymentInit.redirectUrl,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/orders error:", err);
    return NextResponse.json({ error: "Failed to place order" }, { status: 500 });
  }
}
