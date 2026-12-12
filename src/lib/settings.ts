import { prisma } from "./prisma";
import { safeJsonParse } from "./format";

export interface StoreSettings {
  storeName: string;
  shortName: string;
  tagline: string;
  address: string;
  phonePrimary: string;
  phoneSecondary: string;
  email: string;
  deliveryFeeDhaka: number;
  deliveryFeeSuburb: number;
  deliveryFeeOutside: number;
  freeDeliveryThreshold: number;
  mirpurPickupFee: number;
  mirpurAreas: string[];
  enableVisa: boolean;
  enableMastercard: boolean;
  enableBanglaQr: boolean;
  enableCod: boolean;
  banglaQrImageUrl: string;
  banglaQrAccountLabel: string;
  usedCodMinPercent: number;
  usedCodMaxPercent: number;
  usedCodDefaultPercent: number;
  autoApproveUsedListings: boolean;
}

const DEFAULT_SETTINGS: StoreSettings = {
  storeName: "Bondhu Refrigeration & Electronics",
  shortName: "BRE Electronics",
  tagline: "Sales, Service & Mirpur Home Pickup",
  address: "Plot-3, Block-E, Eastern Housing (Pallabi 2nd Phase), Main Road, Mirpur, Dhaka-1216",
  phonePrimary: "01916-154051",
  phoneSecondary: "01819-991316",
  email: "support@brebd.com",
  deliveryFeeDhaka: 120,
  deliveryFeeSuburb: 250,
  deliveryFeeOutside: 450,
  freeDeliveryThreshold: 50000,
  mirpurPickupFee: 0,
  mirpurAreas: [
    "Pallabi & Eastern Housing",
    "Mirpur 1",
    "Mirpur 2",
    "Mirpur 6",
    "Mirpur 7",
    "Mirpur 10",
    "Mirpur 11",
    "Mirpur 12",
    "Mirpur 14",
    "Rupnagar & Duaripara",
    "Kazipara & Shewrapara",
  ],
  enableVisa: true,
  enableMastercard: true,
  enableBanglaQr: true,
  enableCod: true,
  banglaQrImageUrl: "/images/bangla-qr-sample.svg",
  banglaQrAccountLabel: "Pubali Bank PLC — Bondhu Refrigeration & Electronics",
  usedCodMinPercent: 10,
  usedCodMaxPercent: 50,
  usedCodDefaultPercent: 20,
  autoApproveUsedListings: true,
};

export async function getStoreSettings(): Promise<StoreSettings> {
  try {
    const rows = await prisma.siteSetting.findMany();
    const map = new Map(rows.map((r) => [r.key, r.value]));

    const toBool = (k: string, def: boolean) => {
      const val = map.get(k);
      if (val === undefined) return def;
      return val === "true";
    };

    const toNum = (k: string, def: number) => {
      const val = map.get(k);
      if (val === undefined) return def;
      const n = Number(val);
      return Number.isFinite(n) ? n : def;
    };

    return {
      storeName: map.get("storeName") ?? DEFAULT_SETTINGS.storeName,
      shortName: map.get("shortName") ?? DEFAULT_SETTINGS.shortName,
      tagline: map.get("tagline") ?? DEFAULT_SETTINGS.tagline,
      address: map.get("address") ?? DEFAULT_SETTINGS.address,
      phonePrimary: map.get("phonePrimary") ?? DEFAULT_SETTINGS.phonePrimary,
      phoneSecondary: map.get("phoneSecondary") ?? DEFAULT_SETTINGS.phoneSecondary,
      email: map.get("email") ?? DEFAULT_SETTINGS.email,
      deliveryFeeDhaka: toNum("deliveryFeeDhaka", DEFAULT_SETTINGS.deliveryFeeDhaka),
      deliveryFeeSuburb: toNum("deliveryFeeSuburb", DEFAULT_SETTINGS.deliveryFeeSuburb),
      deliveryFeeOutside: toNum("deliveryFeeOutside", DEFAULT_SETTINGS.deliveryFeeOutside),
      freeDeliveryThreshold: toNum("freeDeliveryThreshold", DEFAULT_SETTINGS.freeDeliveryThreshold),
      mirpurPickupFee: toNum("mirpurPickupFee", DEFAULT_SETTINGS.mirpurPickupFee),
      mirpurAreas: safeJsonParse<string[]>(map.get("mirpurAreas"), DEFAULT_SETTINGS.mirpurAreas),
      enableVisa: toBool("enableVisa", DEFAULT_SETTINGS.enableVisa),
      enableMastercard: toBool("enableMastercard", DEFAULT_SETTINGS.enableMastercard),
      enableBanglaQr: toBool("enableBanglaQr", DEFAULT_SETTINGS.enableBanglaQr),
      enableCod: toBool("enableCod", DEFAULT_SETTINGS.enableCod),
      banglaQrImageUrl: map.get("banglaQrImageUrl") ?? DEFAULT_SETTINGS.banglaQrImageUrl,
      banglaQrAccountLabel: map.get("banglaQrAccountLabel") ?? DEFAULT_SETTINGS.banglaQrAccountLabel,
      usedCodMinPercent: toNum("usedCodMinPercent", DEFAULT_SETTINGS.usedCodMinPercent),
      usedCodMaxPercent: toNum("usedCodMaxPercent", DEFAULT_SETTINGS.usedCodMaxPercent),
      usedCodDefaultPercent: toNum("usedCodDefaultPercent", DEFAULT_SETTINGS.usedCodDefaultPercent),
      autoApproveUsedListings: toBool("autoApproveUsedListings", DEFAULT_SETTINGS.autoApproveUsedListings),
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}
