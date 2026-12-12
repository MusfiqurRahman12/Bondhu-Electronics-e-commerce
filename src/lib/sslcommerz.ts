export interface PaymentInitInput {
  tranId: string;
  orderNumber: string;
  totalAmount: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  address: string;
  area: string;
  district: string;
  paymentMethod: "VISA" | "MASTERCARD" | "BANGLA_QR" | "COD";
}

export interface PaymentInitResult {
  mode: "SSLCOMMERZ_LIVE" | "SANDBOX_SIMULATOR" | "DIRECT_QR" | "COD";
  redirectUrl: string | null;
}

export async function initiateGatewayPayment(input: PaymentInitInput): Promise<PaymentInitResult> {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const storeId = process.env.SSLCOMMERZ_STORE_ID?.trim();
  const storePass = process.env.SSLCOMMERZ_STORE_PASSWORD?.trim();
  const isLive = process.env.SSLCOMMERZ_IS_LIVE === "true";

  if (input.paymentMethod === "COD") {
    return { mode: "COD", redirectUrl: null };
  }

  if (input.paymentMethod === "BANGLA_QR") {
    return { mode: "DIRECT_QR", redirectUrl: null };
  }

  // If live/sandbox SSLCommerz merchant credentials are configured, call official SSLCommerz v4 init API
  if (storeId && storePass) {
    const endpoint = isLive
      ? "https://securepay.sslcommerz.com/gwprocess/v4/api.php"
      : "https://sandbox.sslcommerz.com/gwprocess/v4/api.php";

    const form = new URLSearchParams({
      store_id: storeId,
      store_passwd: storePass,
      total_amount: String(input.totalAmount),
      currency: "BDT",
      tran_id: input.tranId,
      success_url: `${appUrl}/api/payment/success?tran_id=${encodeURIComponent(input.tranId)}`,
      fail_url: `${appUrl}/api/payment/fail?tran_id=${encodeURIComponent(input.tranId)}`,
      cancel_url: `${appUrl}/api/payment/cancel?tran_id=${encodeURIComponent(input.tranId)}`,
      ipn_url: `${appUrl}/api/payment/ipn`,
      shipping_method: "Courier",
      product_name: `BRE Order ${input.orderNumber}`,
      product_category: "Electronics",
      product_profile: "physical-goods",
      cus_name: input.customerName,
      cus_email: input.customerEmail || "customer@brebd.com",
      cus_add1: input.address,
      cus_city: input.district || "Dhaka",
      cus_state: input.area || "Mirpur",
      cus_postcode: "1216",
      cus_country: "Bangladesh",
      cus_phone: input.customerPhone,
      ship_name: input.customerName,
      ship_add1: input.address,
      ship_city: input.district || "Dhaka",
      ship_postcode: "1216",
      ship_country: "Bangladesh",
      multi_card_name: input.paymentMethod === "VISA" ? "visacard" : "mastercard",
    });

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: form.toString(),
      });
      const json = (await res.json()) as { status?: string; GatewayPageURL?: string };
      if (json.status === "SUCCESS" && json.GatewayPageURL) {
        return { mode: "SSLCOMMERZ_LIVE", redirectUrl: json.GatewayPageURL };
      }
    } catch (err) {
      console.error("SSLCommerz init failed, falling back to local sandbox simulator:", err);
    }
  }

  return {
    mode: "SANDBOX_SIMULATOR",
    redirectUrl: `/payment/sandbox?tran_id=${encodeURIComponent(input.tranId)}&method=${encodeURIComponent(input.paymentMethod)}`,
  };
}

export async function validateSslcommerzTransaction(valId: string): Promise<boolean> {
  const storeId = process.env.SSLCOMMERZ_STORE_ID?.trim();
  const storePass = process.env.SSLCOMMERZ_STORE_PASSWORD?.trim();
  const isLive = process.env.SSLCOMMERZ_IS_LIVE === "true";

  if (!storeId || !storePass || !valId) return false;

  const base = isLive
    ? "https://securepay.sslcommerz.com/validator/api/validationserverAPI.php"
    : "https://sandbox.sslcommerz.com/validator/api/validationserverAPI.php";

  const url = `${base}?val_id=${encodeURIComponent(valId)}&store_id=${encodeURIComponent(storeId)}&store_passwd=${encodeURIComponent(storePass)}&format=json`;
  try {
    const res = await fetch(url);
    const data = (await res.json()) as { status?: string };
    return data.status === "VALID" || data.status === "VALIDATED";
  } catch {
    return false;
  }
}
