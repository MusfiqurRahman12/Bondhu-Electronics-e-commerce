import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Bondhu Refrigeration & Electronics database...");

  // 1. Users
  const adminHash = await bcrypt.hash("Admin@123", 10);
  const managerHash = await bcrypt.hash("Manager@123", 10);
  const customerHash = await bcrypt.hash("Customer@123", 10);

  const defaultManagerPermissions = JSON.stringify({
    canManageProducts: true,
    canManageFeatured: true,
    canManageSliderTiming: true,
    canManageCategories: true,
    canManageBrands: true,
    canManageOrders: true,
    canManageServices: true,
    canManageVideos: true,
    canManageCoupons: true,
    canManageReviews: true,
    canManageSecondHand: true,
  });

  await prisma.user.upsert({
    where: { email: "admin@brebd.com" },
    update: {},
    create: {
      name: "Md. Rafiqul Islam (Owner)",
      email: "admin@brebd.com",
      phone: "01916154051",
      passwordHash: adminHash,
      role: "ADMIN",
      isActive: true,
      permissionsJson: defaultManagerPermissions,
    },
  });

  await prisma.user.upsert({
    where: { email: "manager@brebd.com" },
    update: {},
    create: {
      name: "Tariq Mahmud (Showroom Manager)",
      email: "manager@brebd.com",
      phone: "01819991316",
      passwordHash: managerHash,
      role: "MANAGER",
      isActive: true,
      permissionsJson: defaultManagerPermissions,
    },
  });

  const customerUser = await prisma.user.upsert({
    where: { email: "customer@brebd.com" },
    update: {},
    create: {
      name: "Nusrat Jahan",
      email: "customer@brebd.com",
      phone: "01711223344",
      passwordHash: customerHash,
      role: "CUSTOMER",
      isActive: true,
      permissionsJson: "{}",
    },
  });

  // 2. Brands (All 10 from BRE signboard)
  const brandInputs = [
    { name: "Gree", slug: "gree", tagline: "Global Leader in Inverter AC", sortOrder: 1 },
    { name: "Walton", slug: "walton", tagline: "Made in Bangladesh Pride", sortOrder: 2 },
    { name: "Samsung", slug: "samsung", tagline: "4K QLED & Digital Appliances", sortOrder: 3 },
    { name: "Haier", slug: "haier", tagline: "Inspired Living Cooling & Laundry", sortOrder: 4 },
    { name: "Sharp", slug: "sharp", tagline: "Japanese Plasmacluster Tech", sortOrder: 5 },
    { name: "Midea", slug: "midea", tagline: "Smart Inverter Cooling", sortOrder: 6 },
    { name: "O General", slug: "o-general", tagline: "Heavy-Duty Tropical Cooling", sortOrder: 7 },
    { name: "Konka", slug: "konka", tagline: "Reliable Freezers & TVs", sortOrder: 8 },
    { name: "Hisense", slug: "hisense", tagline: "Smart Visual & Cooling Tech", sortOrder: 9 },
    { name: "Vision", slug: "vision", tagline: "Smart Home & Kitchen Essentials", sortOrder: 10 },
  ];

  const brands: Record<string, string> = {};
  for (const b of brandInputs) {
    const rec = await prisma.brand.upsert({
      where: { slug: b.slug },
      update: { name: b.name, tagline: b.tagline, sortOrder: b.sortOrder, showInMarquee: true, isActive: true },
      create: { ...b, showInMarquee: true, isActive: true },
    });
    brands[b.slug] = rec.id;
  }

  // 3. Categories & Subcategories
  const categoryTree = [
    {
      name: "Air Conditioners",
      slug: "air-conditioners",
      iconName: "Wind",
      description: "Inverter, Non-Inverter & Commercial Split ACs for Bangladesh weather",
      sortOrder: 1,
      children: [
        { name: "Inverter Split AC", slug: "inverter-split-ac", iconName: "Snowflake", sortOrder: 1 },
        { name: "Non-Inverter AC", slug: "non-inverter-ac", iconName: "Wind", sortOrder: 2 },
        { name: "Commercial & Cassette AC", slug: "commercial-cassette-ac", iconName: "Building2", sortOrder: 3 },
      ],
    },
    {
      name: "Refrigerators & Freezers",
      slug: "refrigerators-freezers",
      iconName: "Refrigerator",
      description: "Direct Cool, Non-Frost Refrigerators & Deep Freezers",
      sortOrder: 2,
      children: [
        { name: "Direct Cool Refrigerator", slug: "direct-cool-fridge", iconName: "Refrigerator", sortOrder: 1 },
        { name: "Non-Frost Refrigerator", slug: "non-frost-fridge", iconName: "Snowflake", sortOrder: 2 },
        { name: "Deep & Chest Freezer", slug: "deep-freezer", iconName: "Box", sortOrder: 3 },
      ],
    },
    {
      name: "Televisions",
      slug: "televisions",
      iconName: "Tv",
      description: "4K UHD Google TVs, Smart Android TVs & Frameless LED TVs",
      sortOrder: 3,
      children: [
        { name: "4K UHD & Google TV", slug: "4k-google-tv", iconName: "Tv", sortOrder: 1 },
        { name: "Smart Android TV", slug: "smart-android-tv", iconName: "Monitor", sortOrder: 2 },
        { name: "Basic LED TV", slug: "basic-led-tv", iconName: "Tv", sortOrder: 3 },
      ],
    },
    {
      name: "Washing Machines",
      slug: "washing-machines",
      iconName: "WashingMachine",
      description: "Front Load, Top Load & Semi-Automatic Washers",
      sortOrder: 4,
      children: [
        { name: "Front Load Automatic", slug: "front-load-washer", iconName: "WashingMachine", sortOrder: 1 },
        { name: "Top Load Automatic", slug: "top-load-washer", iconName: "Disc", sortOrder: 2 },
        { name: "Semi-Automatic Washer", slug: "semi-auto-washer", iconName: "Layers", sortOrder: 3 },
      ],
    },
    {
      name: "Kitchen Appliances",
      slug: "kitchen-appliances",
      iconName: "Microwave",
      description: "Microwave Ovens, Rice Cookers, Blenders & Induction Cookers",
      sortOrder: 5,
      children: [
        { name: "Microwave & Electric Oven", slug: "microwave-oven", iconName: "Microwave", sortOrder: 1 },
        { name: "Rice Cooker & Induction", slug: "rice-cooker-induction", iconName: "Flame", sortOrder: 2 },
        { name: "Blender & Water Purifier", slug: "blender-purifier", iconName: "Droplets", sortOrder: 3 },
      ],
    },
    {
      name: "Power & Voltage Protection",
      slug: "power-protection",
      iconName: "Zap",
      description: "Digital Voltage Stabilizers for AC & Fridge, IPS & UPS",
      sortOrder: 6,
      children: [
        { name: "Voltage Stabilizer", slug: "voltage-stabilizer", iconName: "Zap", sortOrder: 1 },
        { name: "IPS & Inverter Backup", slug: "ips-backup", iconName: "BatteryCharging", sortOrder: 2 },
      ],
    },
  ];

  const cats: Record<string, string> = {};
  for (const c of categoryTree) {
    const parent = await prisma.category.upsert({
      where: { slug: c.slug },
      update: { name: c.name, iconName: c.iconName, description: c.description, sortOrder: c.sortOrder, isActive: true },
      create: { name: c.name, slug: c.slug, iconName: c.iconName, description: c.description, sortOrder: c.sortOrder, isActive: true },
    });
    cats[c.slug] = parent.id;

    for (const sub of c.children) {
      const child = await prisma.category.upsert({
        where: { slug: sub.slug },
        update: { name: sub.name, iconName: sub.iconName, parentId: parent.id, sortOrder: sub.sortOrder, isActive: true },
        create: { name: sub.name, slug: sub.slug, iconName: sub.iconName, parentId: parent.id, sortOrder: sub.sortOrder, isActive: true },
      });
      cats[sub.slug] = child.id;
    }
  }

  // 4. Products + Variations + Images
  const productInputs = [
    {
      name: "Gree Fairy Full DC Inverter Split AC",
      slug: "gree-fairy-inverter-ac",
      sku: "BRE-GREE-FAIRY-15",
      brandId: brands["gree"],
      categoryId: cats["air-conditioners"],
      subcategoryId: cats["inverter-split-ac"],
      shortDescription: "Up to 60% energy saving Cold Plasma DC Inverter AC built for Dhaka peak summer.",
      description:
        "Gree Fairy Inverter Split AC delivers rapid cooling even at 52°C outdoor ambient temperature. Features Golden Fin anti-corrosion condenser, Cold Plasma air purification, and whisper-quiet indoor airflow. Supplied with official warranty and free Mirpur consultation.",
      price: 62500,
      compareAtPrice: 68900,
      costPrice: 54000,
      stock: 14,
      warrantyText: "10 Years Compressor + 1 Year Parts & Service Warranty",
      emiEligible: true,
      emiMonths: 12,
      isFeatured: true,
      featuredOrder: 1,
      imageUrl: "/images/products/ac-gree.svg",
      videoUrl: "https://www.youtube.com/watch?v=aqz-KE-bpKQ",
      videoPosterUrl: "/images/video-poster-ac.svg",
      specs: [
        { label: "Compressor Type", value: "Full DC Inverter Rotary" },
        { label: "Refrigerant", value: "R32 Eco-Friendly" },
        { label: "Energy Saving", value: "Up to 60%" },
        { label: "Condenser", value: "100% Copper Tube + Golden Fin" },
        { label: "Operating Voltage", value: "150V – 260V Wide Range" },
      ],
      variants: [
        { attributeName: "Capacity", label: "1.0 Ton (12,000 BTU)", sku: "BRE-GREE-FAIRY-10", price: 51500, compareAtPrice: 56500, stock: 6, sortOrder: 1 },
        { attributeName: "Capacity", label: "1.5 Ton (18,000 BTU)", sku: "BRE-GREE-FAIRY-15", price: 62500, compareAtPrice: 68900, stock: 14, sortOrder: 2 },
        { attributeName: "Capacity", label: "2.0 Ton (24,000 BTU)", sku: "BRE-GREE-FAIRY-20", price: 79900, compareAtPrice: 86500, stock: 4, sortOrder: 3 },
      ],
    },
    {
      name: "Walton WNI-5F8 Non-Frost Inverter Refrigerator",
      slug: "walton-wni-5f8-inverter-fridge",
      sku: "BRE-WAL-WNI5F8-348",
      brandId: brands["walton"],
      categoryId: cats["refrigerators-freezers"],
      subcategoryId: cats["non-frost-fridge"],
      shortDescription: "Tempered glass door intelligent inverter fridge with Nano Healthcare freshness.",
      description:
        "Engineered in Bangladesh for stable cooling during voltage fluctuations. Equipped with R600a green refrigerant, multi-airflow cooling, and 12-year official compressor warranty.",
      price: 46900,
      compareAtPrice: 51500,
      costPrice: 40500,
      stock: 11,
      warrantyText: "12 Years Compressor + 4 Years Parts Warranty",
      emiEligible: true,
      emiMonths: 12,
      isFeatured: true,
      featuredOrder: 2,
      imageUrl: "/images/products/fridge-walton.svg",
      specs: [
        { label: "Cooling System", value: "No-Frost Multi-Airflow" },
        { label: "Compressor", value: "Intelligent Inverter" },
        { label: "Door Finish", value: "Black Tempered Glass" },
        { label: "Stabilizer", value: "Built-in Wide Voltage Protection" },
      ],
      variants: [
        { attributeName: "Capacity", label: "280 Liters", sku: "BRE-WAL-WNI5F8-280", price: 41900, compareAtPrice: 45900, stock: 5, sortOrder: 1 },
        { attributeName: "Capacity", label: "348 Liters", sku: "BRE-WAL-WNI5F8-348", price: 46900, compareAtPrice: 51500, stock: 11, sortOrder: 2 },
        { attributeName: "Capacity", label: "410 Liters", sku: "BRE-WAL-WNI5F8-410", price: 54500, compareAtPrice: 59900, stock: 4, sortOrder: 3 },
      ],
    },
    {
      name: "Samsung Crystal 4K UHD Smart Google TV",
      slug: "samsung-crystal-4k-uhd-tv",
      sku: "BRE-SAM-CU7000-55",
      brandId: brands["samsung"],
      categoryId: cats["televisions"],
      subcategoryId: cats["4k-google-tv"],
      shortDescription: "PurColor 4K Crystal Processor with HDR10+, Dolby Digital Plus & Voice Remote.",
      description:
        "Ultra-slim bezel 4K Smart TV powered by Samsung Crystal Processor 4K. Supports YouTube 4K, Netflix, Toffee, Chorki, and screen mirroring seamlessly.",
      price: 68500,
      compareAtPrice: 76000,
      costPrice: 59500,
      stock: 9,
      warrantyText: "2 Years Official Panel + 1 Year Parts Warranty",
      emiEligible: true,
      emiMonths: 12,
      isFeatured: true,
      featuredOrder: 3,
      imageUrl: "/images/products/tv-samsung.svg",
      specs: [
        { label: "Resolution", value: "3840 x 2160 (4K UHD)" },
        { label: "Processor", value: "Crystal Processor 4K" },
        { label: "Audio", value: "20W Q-Symphony Dolby" },
        { label: "Connectivity", value: "3x HDMI, 2x USB, Wi-Fi, Bluetooth" },
      ],
      variants: [
        { attributeName: "Screen Size", label: "43 Inch 4K UHD", sku: "BRE-SAM-CU7000-43", price: 48500, compareAtPrice: 54000, stock: 7, sortOrder: 1 },
        { attributeName: "Screen Size", label: "55 Inch 4K UHD", sku: "BRE-SAM-CU7000-55", price: 68500, compareAtPrice: 76000, stock: 9, sortOrder: 2 },
        { attributeName: "Screen Size", label: "65 Inch 4K UHD", sku: "BRE-SAM-CU7000-65", price: 96000, compareAtPrice: 105000, stock: 3, sortOrder: 3 },
      ],
    },
    {
      name: "Haier Direct Motion Front Load Washing Machine",
      slug: "haier-front-load-washing-machine",
      sku: "BRE-HAI-HW80-BP12",
      brandId: brands["haier"],
      categoryId: cats["washing-machines"],
      subcategoryId: cats["front-load-washer"],
      shortDescription: "Direct Drive Inverter motor with Steam Refresh, 15-min Quick Wash & Anti-Bacterial Gasket.",
      description:
        "Designed for Dhaka apartments with low vibration and quiet spin cycles. Features 1200 RPM spin speed, hot-water sanitization, and Pillow Drum fabric protection.",
      price: 53900,
      compareAtPrice: 59900,
      costPrice: 46000,
      stock: 8,
      warrantyText: "10 Years Motor + 2 Years Full Parts Warranty",
      emiEligible: true,
      emiMonths: 12,
      isFeatured: true,
      featuredOrder: 4,
      imageUrl: "/images/products/washer-haier.svg",
      specs: [
        { label: "Motor", value: "Direct Motion BLDC Inverter" },
        { label: "Spin Speed", value: "1200 RPM" },
        { label: "Programs", value: "16 Wash Programs + Steam" },
        { label: "Drum", value: "Stainless Steel Pillow Drum" },
      ],
      variants: [
        { attributeName: "Load Capacity", label: "7 kg Automatic", sku: "BRE-HAI-HW70-BP12", price: 47500, compareAtPrice: 52500, stock: 4, sortOrder: 1 },
        { attributeName: "Load Capacity", label: "8 kg Automatic", sku: "BRE-HAI-HW80-BP12", price: 53900, compareAtPrice: 59900, stock: 8, sortOrder: 2 },
        { attributeName: "Load Capacity", label: "10 kg Automatic", sku: "BRE-HAI-HW100-BP14", price: 66900, compareAtPrice: 72900, stock: 3, sortOrder: 3 },
      ],
    },
    {
      name: "O General Tropical Heavy-Duty Split AC",
      slug: "o-general-tropical-split-ac",
      sku: "BRE-OG-ASGG18",
      brandId: brands["o-general"],
      categoryId: cats["air-conditioners"],
      subcategoryId: cats["non-inverter-ac"],
      shortDescription: "Hyper-tropical rotary compressor built for extreme heat and commercial rooms.",
      description:
        "Legendary O General cooling throw up to 15 meters. Ideal for large bedrooms, clinics, and offices requiring uninterrupted high-ambient cooling.",
      price: 94500,
      compareAtPrice: 102000,
      costPrice: 83000,
      stock: 5,
      warrantyText: "5 Years Compressor + 1 Year Service Warranty",
      emiEligible: true,
      emiMonths: 12,
      isFeatured: true,
      featuredOrder: 5,
      imageUrl: "/images/products/ac-ogeneral.svg",
      specs: [
        { label: "Air Throw", value: "15m Long Reach" },
        { label: "Ambient Rating", value: "Up to 55°C Tropical" },
        { label: "Condenser", value: "Heavy Copper Fin Coil" },
      ],
      variants: [
        { attributeName: "Capacity", label: "1.5 Ton Tropical", sku: "BRE-OG-ASGG18", price: 94500, compareAtPrice: 102000, stock: 5, sortOrder: 1 },
        { attributeName: "Capacity", label: "2.0 Ton Tropical", sku: "BRE-OG-ASGG24", price: 118500, compareAtPrice: 126000, stock: 3, sortOrder: 2 },
      ],
    },
    {
      name: "Midea Xtreme Save Inverter Split AC",
      slug: "midea-xtreme-save-inverter-ac",
      sku: "BRE-MID-XTREME-15",
      brandId: brands["midea"],
      categoryId: cats["air-conditioners"],
      subcategoryId: cats["inverter-split-ac"],
      shortDescription: "iECO Mode energy saver with Prime Guard Hyper Grapfins and Wi-Fi readiness.",
      description:
        "Midea Xtreme Save delivers comfortable sleep cooling at low electricity bills across Bangladesh summers.",
      price: 56500,
      compareAtPrice: 62500,
      costPrice: 48500,
      stock: 10,
      warrantyText: "10 Years Compressor + 1 Year Parts Warranty",
      emiEligible: true,
      emiMonths: 12,
      isFeatured: true,
      featuredOrder: 6,
      imageUrl: "/images/products/ac-midea.svg",
      specs: [
        { label: "Technology", value: "Quattro Inverter iECO" },
        { label: "Refrigerant", value: "R32" },
        { label: "Protection", value: "Hyper Grapfins Anti-Corrosion" },
      ],
      variants: [
        { attributeName: "Capacity", label: "1.0 Ton", sku: "BRE-MID-XTREME-10", price: 46500, compareAtPrice: 51000, stock: 5, sortOrder: 1 },
        { attributeName: "Capacity", label: "1.5 Ton", sku: "BRE-MID-XTREME-15", price: 56500, compareAtPrice: 62500, stock: 10, sortOrder: 2 },
      ],
    },
    {
      name: "Konka Super Freeze Chest Deep Freezer",
      slug: "konka-chest-deep-freezer",
      sku: "BRE-KON-DF250",
      brandId: brands["konka"],
      categoryId: cats["refrigerators-freezers"],
      subcategoryId: cats["deep-freezer"],
      shortDescription: "Dual-mode Fridge/Freezer convertible chest freezer with 100-hour cooling retention.",
      description:
        "Perfect for Eid-ul-Adha and family bulk storage with fast-freeze copper evaporator and thick PUF insulation.",
      price: 33900,
      compareAtPrice: 37500,
      costPrice: 28500,
      stock: 12,
      warrantyText: "10 Years Compressor Warranty",
      emiEligible: true,
      emiMonths: 6,
      isFeatured: false,
      featuredOrder: 10,
      imageUrl: "/images/products/freezer-konka.svg",
      specs: [
        { label: "Mode", value: "Convertible Freezer / Chiller" },
        { label: "Retention", value: "Up to 100 Hours Power Cut Hold" },
        { label: "Basket", value: "Removable Wire Basket + Lock" },
      ],
      variants: [
        { attributeName: "Capacity", label: "200 Liters", sku: "BRE-KON-DF200", price: 29900, compareAtPrice: 33500, stock: 7, sortOrder: 1 },
        { attributeName: "Capacity", label: "250 Liters", sku: "BRE-KON-DF250", price: 33900, compareAtPrice: 37500, stock: 12, sortOrder: 2 },
        { attributeName: "Capacity", label: "320 Liters", sku: "BRE-KON-DF320", price: 41500, compareAtPrice: 45500, stock: 5, sortOrder: 3 },
      ],
    },
    {
      name: "Haier Twin Inverter Glass Door Refrigerator",
      slug: "haier-twin-inverter-fridge",
      sku: "BRE-HAI-HRB320",
      brandId: brands["haier"],
      categoryId: cats["refrigerators-freezers"],
      subcategoryId: cats["direct-cool-fridge"],
      shortDescription: "1-Hour Icing technology with Twin Inverter energy efficiency and Deo Fresh.",
      description:
        "Combines sleek mirror-finish glass doors with turbo icing and dedicated vegetable crisp zone.",
      price: 49800,
      compareAtPrice: 54900,
      costPrice: 42500,
      stock: 7,
      warrantyText: "10 Years Compressor + 2 Years Parts Warranty",
      emiEligible: true,
      emiMonths: 12,
      isFeatured: false,
      featuredOrder: 11,
      imageUrl: "/images/products/fridge-haier.svg",
      specs: [
        { label: "Compressor", value: "Twin Inverter" },
        { label: "Icing", value: "1-Hour Turbo Icing" },
        { label: "Shelves", value: "Toughened Spill-Proof Glass" },
      ],
      variants: [
        { attributeName: "Capacity", label: "320 Liters", sku: "BRE-HAI-HRB320", price: 49800, compareAtPrice: 54900, stock: 7, sortOrder: 1 },
        { attributeName: "Capacity", label: "375 Liters", sku: "BRE-HAI-HRB375", price: 56500, compareAtPrice: 61500, stock: 4, sortOrder: 2 },
      ],
    },
    {
      name: "Vision 43-Inch Frameless Google TV",
      slug: "vision-43-google-tv",
      sku: "BRE-VIS-G43S",
      brandId: brands["vision"],
      categoryId: cats["televisions"],
      subcategoryId: cats["smart-android-tv"],
      shortDescription: "Official Google TV OS with Chromecast built-in, Google Assistant & Dolby Audio.",
      description:
        "Great value smart entertainment for Bangladeshi households with official Vision warranty and nationwide service.",
      price: 32900,
      compareAtPrice: 36900,
      costPrice: 27800,
      stock: 15,
      warrantyText: "4 Years Panel & Service Warranty",
      emiEligible: true,
      emiMonths: 6,
      isFeatured: false,
      featuredOrder: 12,
      imageUrl: "/images/products/tv-vision.svg",
      specs: [
        { label: "OS", value: "Official Google TV" },
        { label: "Storage", value: "2GB RAM / 16GB ROM" },
        { label: "Audio", value: "20W Box Speaker Dolby" },
      ],
      variants: [
        { attributeName: "Screen Size", label: "32 Inch HD Smart", sku: "BRE-VIS-G32S", price: 21500, compareAtPrice: 24500, stock: 10, sortOrder: 1 },
        { attributeName: "Screen Size", label: "43 Inch FHD Google TV", sku: "BRE-VIS-G43S", price: 32900, compareAtPrice: 36900, stock: 15, sortOrder: 2 },
      ],
    },
    {
      name: "Sharp 25L Convection Grill Microwave Oven",
      slug: "sharp-25l-convection-microwave",
      sku: "BRE-SHP-R75MT",
      brandId: brands["sharp"],
      categoryId: cats["kitchen-appliances"],
      subcategoryId: cats["microwave-oven"],
      shortDescription: "900W power with 11 Auto-Cook menus, Quartz Grill & Defrost timer.",
      description:
        "Durable Japanese-engineered microwave oven ideal for baking, grilling, and quick daily reheating.",
      price: 16900,
      compareAtPrice: 19200,
      costPrice: 14200,
      stock: 16,
      warrantyText: "1 Year Official Parts & Magnetron Warranty",
      emiEligible: false,
      emiMonths: 6,
      isFeatured: false,
      featuredOrder: 13,
      imageUrl: "/images/products/microwave-sharp.svg",
      specs: [
        { label: "Capacity", value: "25 Liters" },
        { label: "Output Power", value: "900W + 1000W Grill" },
        { label: "Control", value: "Digital Touch + Child Lock" },
      ],
      variants: [
        { attributeName: "Model", label: "25L Grill + Solo", sku: "BRE-SHP-R75MT", price: 16900, compareAtPrice: 19200, stock: 16, sortOrder: 1 },
        { attributeName: "Model", label: "30L Convection Bake", sku: "BRE-SHP-R95MT", price: 22900, compareAtPrice: 25500, stock: 6, sortOrder: 2 },
      ],
    },
    {
      name: "Vision Digital Rice & Induction Combo",
      slug: "vision-digital-rice-cooker",
      sku: "BRE-VIS-RC28",
      brandId: brands["vision"],
      categoryId: cats["kitchen-appliances"],
      subcategoryId: cats["rice-cooker-induction"],
      shortDescription: "Double inner pot heavy-duty rice cooker with auto keep-warm thermal fuse.",
      description:
        "Essential Bangladeshi kitchen companion featuring stainless lid, steamer tray, and thermal overload protection.",
      price: 3850,
      compareAtPrice: 4400,
      costPrice: 3100,
      stock: 28,
      warrantyText: "1 Year Official Warranty",
      emiEligible: false,
      emiMonths: 3,
      isFeatured: false,
      featuredOrder: 14,
      imageUrl: "/images/products/kitchen-vision.svg",
      specs: [
        { label: "Inner Pot", value: "Double Non-Stick Heavy Pot" },
        { label: "Power", value: "1000W Fast Boil" },
      ],
      variants: [
        { attributeName: "Capacity", label: "1.8 Liters", sku: "BRE-VIS-RC18", price: 3250, compareAtPrice: 3750, stock: 14, sortOrder: 1 },
        { attributeName: "Capacity", label: "2.8 Liters", sku: "BRE-VIS-RC28", price: 3850, compareAtPrice: 4400, stock: 28, sortOrder: 2 },
      ],
    },
    {
      name: "Walton Servo Digital Voltage Stabilizer",
      slug: "walton-digital-voltage-stabilizer",
      sku: "BRE-WAL-AVR2000",
      brandId: brands["walton"],
      categoryId: cats["power-protection"],
      subcategoryId: cats["voltage-stabilizer"],
      shortDescription: "High-precision AVR protector for Refrigerators, Smart TVs & Inverter ACs.",
      description:
        "Protects sensitive inverter PCBs from sudden surges and brownouts across 130V–270V input fluctuations.",
      price: 4950,
      compareAtPrice: 5600,
      costPrice: 4100,
      stock: 20,
      warrantyText: "2 Years Official Replacement Warranty",
      emiEligible: false,
      emiMonths: 3,
      isFeatured: false,
      featuredOrder: 15,
      imageUrl: "/images/products/stabilizer-walton.svg",
      specs: [
        { label: "Input Range", value: "130V – 270V AC" },
        { label: "Output", value: "220V ± 3% Regulated" },
        { label: "Display", value: "Digital LED Delay Timer" },
      ],
      variants: [
        { attributeName: "Load Rating", label: "1000VA (For Fridge / TV)", sku: "BRE-WAL-AVR1000", price: 3650, compareAtPrice: 4200, stock: 12, sortOrder: 1 },
        { attributeName: "Load Rating", label: "2000VA (For 1.5 Ton AC)", sku: "BRE-WAL-AVR2000", price: 4950, compareAtPrice: 5600, stock: 20, sortOrder: 2 },
        { attributeName: "Load Rating", label: "3000VA (For 2.0 Ton AC)", sku: "BRE-WAL-AVR3000", price: 6850, compareAtPrice: 7500, stock: 8, sortOrder: 3 },
      ],
    },
  ];

  const createdProducts: Record<string, string> = {};

  for (const p of productInputs) {
    const existing = await prisma.product.findUnique({ where: { slug: p.slug } });
    if (existing) {
      createdProducts[p.slug] = existing.id;
      continue;
    }

    const created = await prisma.product.create({
      data: {
        name: p.name,
        slug: p.slug,
        sku: p.sku,
        brandId: p.brandId,
        categoryId: p.categoryId,
        subcategoryId: p.subcategoryId,
        shortDescription: p.shortDescription,
        description: p.description,
        price: p.price,
        compareAtPrice: p.compareAtPrice,
        costPrice: p.costPrice,
        stock: p.stock,
        warrantyText: p.warrantyText,
        emiEligible: p.emiEligible,
        emiMonths: p.emiMonths,
        isFeatured: p.isFeatured,
        featuredOrder: p.featuredOrder,
        isActive: true,
        isArchived: false,
        specsJson: JSON.stringify(p.specs),
        videoUrl: p.videoUrl ?? null,
        videoPosterUrl: p.videoPosterUrl ?? null,
        ratingAvg: 4.8,
        reviewCount: 1,
        images: {
          create: [
            {
              url: p.imageUrl,
              alt: p.name,
              sortOrder: 0,
              isPrimary: true,
            },
          ],
        },
        variants: {
          create: p.variants.map((v) => ({
            attributeName: v.attributeName,
            label: v.label,
            sku: v.sku,
            price: v.price,
            compareAtPrice: v.compareAtPrice,
            stock: v.stock,
            sortOrder: v.sortOrder,
            isActive: true,
          })),
        },
        reviews: {
          create: [
            {
              userId: customerUser.id,
              authorName: "Kamrul Hasan (Mirpur-11)",
              rating: 5,
              title: "Original product & fast delivery",
              comment: "Bought from Bondhu Electronics Mirpur showroom. Genuine seal, official warranty card stamped, and clean installation.",
              isVerifiedPurchase: true,
              adminReply: "Thank you for trusting Bondhu Refrigeration & Electronics!",
              isApproved: true,
            },
          ],
        },
      },
    });
    createdProducts[p.slug] = created.id;
  }

  // 5. Slider Configs (Admin & Manager controllable)
  await prisma.sliderConfig.upsert({
    where: { key: "HERO_SLIDER" },
    update: {},
    create: {
      key: "HERO_SLIDER",
      autoRotate: true,
      intervalMs: 5000,
      transitionType: "fade",
      transitionDurationMs: 500,
      pauseOnHover: true,
      loop: true,
    },
  });

  await prisma.sliderConfig.upsert({
    where: { key: "FEATURED_SLIDER" },
    update: {},
    create: {
      key: "FEATURED_SLIDER",
      autoRotate: true,
      intervalMs: 4000,
      transitionType: "slide",
      transitionDurationMs: 450,
      pauseOnHover: true,
      loop: true,
    },
  });

  // 6. Hero Slides
  const heroCount = await prisma.heroSlide.count();
  if (heroCount === 0) {
    await prisma.heroSlide.createMany({
      data: [
        {
          title: "Gree Fairy Full DC Inverter AC — Built for Dhaka Summer",
          subtitle: "Save up to 60% electricity with 10-year official compressor warranty & fast Mirpur installation.",
          badgeText: "SUMMER FEATURED",
          ctaLabel: "Shop Inverter ACs",
          ctaHref: "/products/gree-fairy-inverter-ac",
          imageUrl: "/images/products/ac-gree.svg",
          productId: createdProducts["gree-fairy-inverter-ac"] ?? null,
          sortOrder: 1,
          isActive: true,
        },
        {
          title: "Walton Non-Frost Glass Door Refrigerators",
          subtitle: "Official 12-year compressor warranty, EMI available, and same-day delivery inside Dhaka.",
          badgeText: "TOP SELLER",
          ctaLabel: "Explore Fridges",
          ctaHref: "/products/walton-wni-5f8-inverter-fridge",
          imageUrl: "/images/products/fridge-walton.svg",
          productId: createdProducts["walton-wni-5f8-inverter-fridge"] ?? null,
          sortOrder: 2,
          isActive: true,
        },
        {
          title: "Home Repair & Free Mirpur Appliance Pickup",
          subtitle: "Certified technicians for AC, Fridge, Washing Machine & TV — at your home or picked up from Mirpur.",
          badgeText: "SALES & SERVICE",
          ctaLabel: "Book Service",
          ctaHref: "/services",
          imageUrl: "/images/showroom-open.jpg",
          sortOrder: 3,
          isActive: true,
        },
      ],
    });
  }

  // 7. Service Videos (YouTube links + custom poster image override)
  const videoCount = await prisma.serviceVideo.count();
  if (videoCount === 0) {
    await prisma.serviceVideo.createMany({
      data: [
        {
          title: "AC Master Wash, Jet Servicing & Gas Refill",
          subtitle: "See how our Mirpur technicians clean indoor coils, drain lines & pressure-test R32 refrigerant at your home.",
          youtubeUrl: "https://www.youtube.com/watch?v=aqz-KE-bpKQ",
          youtubeId: "aqz-KE-bpKQ",
          posterImageUrl: "/images/video-poster-ac.svg",
          category: "HOME_PICKUP",
          sortOrder: 1,
          isActive: true,
        },
        {
          title: "Refrigerator Compressor & Inverter PCB Repair Lab",
          subtitle: "Genuine compressor replacement & digital relay diagnostics at our Pallabi Mirpur-12 service center.",
          youtubeUrl: "https://www.youtube.com/watch?v=LXb3EKWsInQ",
          youtubeId: "LXb3EKWsInQ",
          posterImageUrl: "/images/video-poster-fridge.svg",
          category: "REPAIR",
          sortOrder: 2,
          isActive: true,
        },
        {
          title: "Mirpur Doorstep Appliance Pickup & Safe Return",
          subtitle: "Dedicated van pickup across Mirpur 1, 2, 6, 10, 11, 12, Pallabi & Eastern Housing with warranty slip.",
          youtubeUrl: "https://www.youtube.com/watch?v=ScMzIvxBSi4",
          youtubeId: "ScMzIvxBSi4",
          posterImageUrl: "/images/video-poster-pickup.svg",
          category: "HOME_PICKUP",
          sortOrder: 3,
          isActive: true,
        },
      ],
    });
  }

  // 8. Sample Service Request Ticket
  await prisma.serviceRequest.upsert({
    where: { ticketNumber: "SRV-2026-1001" },
    update: {},
    create: {
      ticketNumber: "SRV-2026-1001",
      customerName: "Sajjad Hossain",
      phone: "01715009988",
      serviceMode: "MIRPUR_PICKUP",
      applianceType: "Refrigerator",
      brandName: "Walton",
      modelInfo: "280L Direct Cool",
      issueDescription: "Freezer compartment cooling weak; need compressor check & pickup from Mirpur-11.",
      mirpurArea: "Mirpur 11",
      address: "Road 4, Block C, Mirpur 11, Dhaka-1216",
      preferredDate: "2026-12-10",
      preferredSlot: "Afternoon (2 PM - 5 PM)",
      status: "CONFIRMED",
      estimatedCost: 1200,
      adminNotes: "Pickup van scheduled for 2:30 PM.",
    },
  });

  // 9. Coupons
  await prisma.coupon.upsert({
    where: { code: "BRE10" },
    update: {},
    create: {
      code: "BRE10",
      discountType: "PERCENT",
      discountValue: 10,
      minOrderAmount: 10000,
      maxDiscount: 3000,
      isActive: true,
    },
  });

  await prisma.coupon.upsert({
    where: { code: "MIRPUR500" },
    update: {},
    create: {
      code: "MIRPUR500",
      discountType: "FIXED",
      discountValue: 500,
      minOrderAmount: 5000,
      isActive: true,
    },
  });

  // 10. Site Settings
  const settingsData: Array<{ key: string; value: string }> = [
    { key: "storeName", value: "Bondhu Refrigeration & Electronics" },
    { key: "shortName", value: "BRE Electronics" },
    { key: "tagline", value: "Sales, Service & Mirpur Home Pickup" },
    { key: "address", value: "Plot-3, Block-E, Eastern Housing (Pallabi 2nd Phase), Main Road, Mirpur, Dhaka-1216" },
    { key: "phonePrimary", value: "01916-154051" },
    { key: "phoneSecondary", value: "01819-991316" },
    { key: "email", value: "support@brebd.com" },
    { key: "deliveryFeeDhaka", value: "120" },
    { key: "deliveryFeeSuburb", value: "250" },
    { key: "deliveryFeeOutside", value: "450" },
    { key: "freeDeliveryThreshold", value: "50000" },
    { key: "mirpurPickupFee", value: "0" },
    {
      key: "mirpurAreas",
      value: JSON.stringify([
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
      ]),
    },
    { key: "enableVisa", value: "true" },
    { key: "enableMastercard", value: "true" },
    { key: "enableBanglaQr", value: "true" },
    { key: "enableCod", value: "true" },
    { key: "banglaQrImageUrl", value: "/images/bangla-qr-sample.svg" },
    { key: "banglaQrAccountLabel", value: "Pubali Bank PLC — Bondhu Refrigeration & Electronics" },
    { key: "usedCodMinPercent", value: "10" },
    { key: "usedCodMaxPercent", value: "50" },
    { key: "usedCodDefaultPercent", value: "20" },
    { key: "autoApproveUsedListings", value: "true" },
  ];

  for (const s of settingsData) {
    await prisma.siteSetting.upsert({
      where: { key: s.key },
      update: {},
      create: s,
    });
  }

  // 11. Sample Second-Hand Electronics Marketplace Listings
  const usedCount = await prisma.usedProduct.count();
  if (usedCount === 0) {
    const dayMs = 86_400_000;
    const now = Date.now();
    const usedSamples = [
      {
        productName: "Used Gree 1.5 Ton Split Inverter AC",
        slug: "used-gree-1-5-ton-inverter-ac",
        modelName: "Gree GS-18XFV32",
        categoryId: cats["air-conditioners"],
        conditionGrade: "Like New",
        conditionDescription:
          "Used 14 months in Mirpur-11 apartment. Recently jet-washed by BRE technician, copper pipe included, zero gas leak, remote intact.",
        askingPrice: 36500,
        isNegotiable: true,
        stock: 1,
        sellerName: "Mahmudul Hasan",
        sellerPhone: "01712-445566",
        sellerId: customerUser.id,
        createdByRole: "CUSTOMER",
        status: "ACTIVE",
        expiryDays: 30,
        expiresAt: new Date(now + 30 * dayMs),
        images: ["/images/products/ac-gree.svg", "/images/products/ac-midea.svg"],
      },
      {
        productName: "Used Walton 280L Tempered Glass Fridge",
        slug: "used-walton-280l-glass-fridge",
        modelName: "Walton WFE-2H2-GDEL",
        categoryId: cats["refrigerators-freezers"],
        conditionGrade: "Good",
        conditionDescription:
          "2 years used, shifting residence so selling. Fast freezing, clean rubber gasket, minor side scratch only.",
        askingPrice: 23500,
        isNegotiable: true,
        stock: 1,
        sellerName: "Farhana Yasmin",
        sellerPhone: "01819-334455",
        createdByRole: "CUSTOMER",
        status: "ACTIVE",
        expiryDays: 20,
        expiresAt: new Date(now + 20 * dayMs),
        images: ["/images/products/fridge-walton.svg"],
      },
      {
        productName: "Used Samsung 43-Inch 4K Smart TV (BRE Tested)",
        slug: "used-samsung-43-4k-smart-tv",
        modelName: "Samsung UA43AU7700",
        categoryId: cats["televisions"],
        conditionGrade: "Like New",
        conditionDescription:
          "Showroom trade-in unit checked at BRE Pallabi Lab. Bright display panel, zero dead pixels, original box & smart remote included.",
        askingPrice: 31000,
        isNegotiable: false,
        stock: 1,
        sellerName: "BRE Certified Pre-Owned",
        sellerPhone: "01916-154051",
        createdByRole: "ADMIN",
        status: "ACTIVE",
        expiryDays: 45,
        expiresAt: new Date(now + 45 * dayMs),
        images: ["/images/products/tv-samsung.svg"],
      },
      {
        productName: "Used Haier 7kg Front Load Washing Machine",
        slug: "used-haier-7kg-front-load-washer",
        modelName: "Haier HW70-B12636",
        categoryId: cats["washing-machines"],
        conditionGrade: "Good",
        conditionDescription:
          "Direct drive inverter washer, 1.5 years used. Drum bearing & spin cycle tested smoothly.",
        askingPrice: 27000,
        isNegotiable: true,
        stock: 1,
        sellerName: "Tanvir Rahman",
        sellerPhone: "01911-887766",
        createdByRole: "CUSTOMER",
        status: "ACTIVE",
        expiryDays: 15,
        expiresAt: new Date(now + 15 * dayMs),
        images: ["/images/products/washer-haier.svg"],
      },
    ];

    for (const u of usedSamples) {
      await prisma.usedProduct.create({
        data: {
          productName: u.productName,
          slug: u.slug,
          modelName: u.modelName,
          categoryId: u.categoryId,
          conditionGrade: u.conditionGrade,
          conditionDescription: u.conditionDescription,
          askingPrice: u.askingPrice,
          isNegotiable: u.isNegotiable,
          stock: u.stock,
          sellerName: u.sellerName,
          sellerPhone: u.sellerPhone,
          sellerId: u.sellerId ?? null,
          createdByRole: u.createdByRole,
          status: u.status,
          expiryDays: u.expiryDays,
          expiresAt: u.expiresAt,
          images: {
            create: u.images.map((url, idx) => ({ url, sortOrder: idx })),
          },
        },
      });
    }
  }

  console.log("Seed completed successfully!");
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
