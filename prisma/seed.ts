import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const STANDARD_SIZING_CHART = JSON.stringify({
  unit: 'cm',
  rows: [
    { size: 'XS', chest: '86–91', waist: '71–76', hip: '88–93', length: '108' },
    { size: 'S', chest: '92–97', waist: '77–82', hip: '94–99', length: '110' },
    { size: 'M', chest: '98–103', waist: '83–88', hip: '100–105', length: '112' },
    { size: 'L', chest: '104–110', waist: '89–95', hip: '106–112', length: '114' },
    { size: 'XL', chest: '111–118', waist: '96–103', hip: '113–120', length: '116' },
  ],
});

const FOOTWEAR_SIZING_CHART = JSON.stringify({
  unit: 'EU / UK / US',
  rows: [
    { size: '40', chest: 'UK 6', waist: 'US 7', hip: '25.5 cm', length: 'Standard' },
    { size: '41', chest: 'UK 7', waist: 'US 8', hip: '26.2 cm', length: 'Standard' },
    { size: '42', chest: 'UK 8', waist: 'US 9', hip: '26.9 cm', length: 'Standard' },
    { size: '43', chest: 'UK 9', waist: 'US 10', hip: '27.6 cm', length: 'Standard' },
    { size: '44', chest: 'UK 10', waist: 'US 11', hip: '28.3 cm', length: 'Standard' },
  ],
});

async function main() {
  console.log('Seeding ATELIER NOIR database...');

  // 1. Users (ADMIN, STAFF, CUSTOMER)
  const adminPassword = await bcrypt.hash('AtelierAdmin2026!', 10);
  const staffPassword = await bcrypt.hash('AtelierStaff2026!', 10);
  const customerPassword = await bcrypt.hash('AtelierGuest2026!', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@ateliernoir.luxury' },
    update: {},
    create: {
      email: 'admin@ateliernoir.luxury',
      name: 'Kofi Mensah',
      passwordHash: adminPassword,
      role: 'ADMIN',
      marketingOptIn: true,
      defaultCurrency: 'USD',
      emailVerified: true,
      phone: '+233 24 000 0001',
    },
  });

  const staff = await prisma.user.upsert({
    where: { email: 'staff@ateliernoir.luxury' },
    update: {},
    create: {
      email: 'staff@ateliernoir.luxury',
      name: 'Amara Okafor',
      passwordHash: staffPassword,
      role: 'STAFF',
      marketingOptIn: true,
      defaultCurrency: 'NGN',
      emailVerified: true,
      phone: '+234 803 000 0002',
    },
  });

  const customer = await prisma.user.upsert({
    where: { email: 'collector@ateliernoir.luxury' },
    update: {},
    create: {
      email: 'collector@ateliernoir.luxury',
      name: 'Zara Diallo',
      passwordHash: customerPassword,
      role: 'CUSTOMER',
      marketingOptIn: true,
      defaultCurrency: 'USD',
      emailVerified: true,
      phone: '+44 7700 900123',
    },
  });

  const secondCustomer = await prisma.user.upsert({
    where: { email: 'kwame@example.com' },
    update: {},
    create: {
      email: 'kwame@example.com',
      name: 'Kwame Boateng',
      passwordHash: customerPassword,
      role: 'CUSTOMER',
      marketingOptIn: false,
      defaultCurrency: 'GHS',
      emailVerified: true,
      phone: '+233 20 555 0198',
    },
  });

  // Addresses
  const existingAddresses = await prisma.address.count({ where: { userId: customer.id } });
  if (existingAddresses === 0) {
    await prisma.address.createMany({
      data: [
        {
          userId: customer.id,
          label: 'London Residence',
          fullName: 'Zara Diallo',
          phone: '+44 7700 900123',
          line1: '14 Mount Street',
          line2: 'Mayfair',
          city: 'London',
          state: 'Greater London',
          postalCode: 'W1K 2TH',
          country: 'United Kingdom',
          isDefault: true,
        },
        {
          userId: customer.id,
          label: 'Lagos Studio',
          fullName: 'Zara Diallo',
          phone: '+234 809 555 0144',
          line1: '28 Bourdillon Road',
          line2: 'Ikoyi',
          city: 'Lagos',
          state: 'Lagos State',
          postalCode: '101233',
          country: 'Nigeria',
          isDefault: false,
        },
      ],
    });
  }

  // 2. Categories
  const categorySpecs = [
    {
      name: 'Ready-to-Wear',
      slug: 'ready-to-wear',
      description: 'Architectural coats, tailoring, and structured silhouettes.',
      imageUrl: '/images/kente-blazer.jpg',
      sortOrder: 1,
    },
    {
      name: 'Bespoke',
      slug: 'bespoke',
      description: 'Made-to-measure ceremonial and modern Agbada tailoring.',
      imageUrl: '/images/bespoke-suit.jpg',
      sortOrder: 2,
    },
    {
      name: 'Textiles',
      slug: 'textiles',
      description: 'Hand-loomed Kente stoles, Adire linen, and Bogolan yardage.',
      imageUrl: '/images/textile-scarf.jpg',
      sortOrder: 3,
    },
    {
      name: 'Footwear',
      slug: 'footwear',
      description: 'Sculpted vegetable-tanned leather boots and minimal slides.',
      imageUrl: '/images/footwear-boot.jpg',
      sortOrder: 4,
    },
    {
      name: 'Accessories',
      slug: 'accessories',
      description: 'Architectural calfskin carry goods and oxidized brass objects.',
      imageUrl: '/images/accessories-leather.jpg',
      sortOrder: 5,
    },
  ];

  const categories: Record<string, string> = {};
  for (const cat of categorySpecs) {
    const saved = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, description: cat.description, imageUrl: cat.imageUrl, sortOrder: cat.sortOrder },
      create: cat,
    });
    categories[cat.slug] = saved.id;
  }

  // 3. Collections
  const collectionSpecs = [
    {
      name: 'Monolith 01',
      slug: 'monolith-01',
      subtitle: 'Autumn / Winter Capsule',
      description: 'Stark architectural tailoring cut from Ghanaian Kente wool jacquards and heavy Malian mudcloth.',
      heroImage: '/images/hero-campaign.jpg',
      isFeatured: true,
      sortOrder: 1,
    },
    {
      name: 'Indigo Noire',
      slug: 'indigo-noire',
      subtitle: 'Abeokuta Adire Series',
      description: 'Organic resist-dyed Nigerian linens reimagined in tonal obsidian, graphite, and bone.',
      heroImage: '/images/editorial-lookbook.jpg',
      isFeatured: true,
      sortOrder: 2,
    },
    {
      name: 'Accra Form',
      slug: 'accra-form',
      subtitle: 'Ceremonial Minimalism',
      description: 'Bespoke Agbada tailoring, pleated column dresses, and sculpted evening essentials.',
      heroImage: '/images/ankara-dress.jpg',
      isFeatured: true,
      sortOrder: 3,
    },
  ];

  const collections: Record<string, string> = {};
  for (const col of collectionSpecs) {
    const saved = await prisma.collection.upsert({
      where: { slug: col.slug },
      update: { ...col },
      create: col,
    });
    collections[col.slug] = saved.id;
  }

  // 4. Products + Variants + Images
  const productSpecs = [
    {
      name: 'Kumasi Kente Double-Breasted Blazer',
      slug: 'kumasi-kente-blazer',
      subtitle: 'Hand-loomed wool jacquard tailoring',
      description:
        'Cut with a razor-sharp architectural shoulder in our Accra atelier, the Kumasi Blazer reinterprets Ashanti Kente geometry through a stark monochrome wool-silk jacquard. Finished with horn buttons, Bemberg cupro lining, and a subtle double vent for fluid movement.',
      fabricOrigin: 'Kente — Kumasi, Ghana',
      careInstructions: 'Specialist dry clean only. Store on a wide-shouldered cedar hanger.',
      featured: true,
      isBespokeAvailable: true,
      leadTimeDays: 5,
      categorySlug: 'ready-to-wear',
      collectionSlug: 'monolith-01',
      sizingChartJson: STANDARD_SIZING_CHART,
      images: [
        { url: '/images/kente-blazer.jpg', alt: 'Kumasi Kente Double-Breasted Blazer front studio view' },
        { url: '/images/hero-campaign.jpg', alt: 'Kumasi Kente tailoring editorial lookbook' },
        { url: '/images/artisan-story.jpg', alt: 'Master weaver hand-looming Kente cloth in Kumasi' },
      ],
      variants: [
        { sku: 'AN-KBL-BLK-S', size: 'S', color: 'Obsidian', colorHex: '#0D0D0D', stock: 12, cost: 26000, price: 89000, compareAt: 105000 },
        { sku: 'AN-KBL-BLK-M', size: 'M', color: 'Obsidian', colorHex: '#0D0D0D', stock: 18, cost: 26000, price: 89000, compareAt: 105000 },
        { sku: 'AN-KBL-BLK-L', size: 'L', color: 'Obsidian', colorHex: '#0D0D0D', stock: 4, cost: 26000, price: 89000, compareAt: 105000 },
        { sku: 'AN-KBL-CHR-M', size: 'M', color: 'Charcoal', colorHex: '#3A3A3C', stock: 7, cost: 26000, price: 89000 },
        { sku: 'AN-KBL-CHR-XL', size: 'XL', color: 'Charcoal', colorHex: '#3A3A3C', stock: 2, cost: 26000, price: 89000 },
      ],
    },
    {
      name: 'Abeokuta Adire Linen Trench',
      slug: 'abeokuta-adire-trench',
      subtitle: 'Resist-dyed heavyweight Belgian-Nigerian linen',
      description:
        'A floor-grazing monochrome silhouette developed alongside third-generation dye masters in Abeokuta. Each coat features a one-of-one tonal Adire resist-dye wave motif softened through three cold mineral washes.',
      fabricOrigin: 'Adire — Abeokuta, Nigeria',
      careInstructions: 'Gentle cold dry clean. Steam lightly on reverse.',
      featured: true,
      isBespokeAvailable: true,
      leadTimeDays: 7,
      categorySlug: 'ready-to-wear',
      collectionSlug: 'indigo-noire',
      sizingChartJson: STANDARD_SIZING_CHART,
      images: [
        { url: '/images/adire-coat.jpg', alt: 'Abeokuta Adire Linen Trench studio view' },
        { url: '/images/editorial-lookbook.jpg', alt: 'Monochrome outerwear campaign on travertine steps' },
      ],
      variants: [
        { sku: 'AN-ADT-GRP-XS', size: 'XS', color: 'Graphite Adire', colorHex: '#2C2C2E', stock: 6, cost: 22000, price: 78000 },
        { sku: 'AN-ADT-GRP-S', size: 'S', color: 'Graphite Adire', colorHex: '#2C2C2E', stock: 9, cost: 22000, price: 78000 },
        { sku: 'AN-ADT-GRP-M', size: 'M', color: 'Graphite Adire', colorHex: '#2C2C2E', stock: 14, cost: 22000, price: 78000 },
        { sku: 'AN-ADT-GRP-L', size: 'L', color: 'Graphite Adire', colorHex: '#2C2C2E', stock: 3, cost: 22000, price: 78000 },
      ],
    },
    {
      name: 'Bamako Bogolan Field Jacket',
      slug: 'bamako-bogolan-jacket',
      subtitle: 'Hand-painted mudcloth cropped outerwear',
      description:
        'Structured from densely woven Malian cotton strips and hand-finished using fermented river mud pigments in stark charcoal and bone white. Engineered with concealed magnetic placket hardware and internal document pockets.',
      fabricOrigin: 'Bogolan — Bamako, Mali',
      careInstructions: 'Spot clean with damp cloth or specialist textile care.',
      featured: true,
      isBespokeAvailable: false,
      leadTimeDays: 3,
      categorySlug: 'ready-to-wear',
      collectionSlug: 'monolith-01',
      sizingChartJson: STANDARD_SIZING_CHART,
      images: [
        { url: '/images/bogolan-jacket.jpg', alt: 'Bamako Bogolan Field Jacket studio view' },
        { url: '/images/hero-campaign.jpg', alt: 'Architectural outerwear campaign view' },
      ],
      variants: [
        { sku: 'AN-BGJ-BON-S', size: 'S', color: 'Bone / Slate', colorHex: '#48484A', stock: 11, cost: 19500, price: 69000, compareAt: 79000 },
        { sku: 'AN-BGJ-BON-M', size: 'M', color: 'Bone / Slate', colorHex: '#48484A', stock: 15, cost: 19500, price: 69000, compareAt: 79000 },
        { sku: 'AN-BGJ-BON-L', size: 'L', color: 'Bone / Slate', colorHex: '#48484A', stock: 8, cost: 19500, price: 69000, compareAt: 79000 },
        { sku: 'AN-BGJ-BON-XL', size: 'XL', color: 'Bone / Slate', colorHex: '#48484A', stock: 1, cost: 19500, price: 69000, compareAt: 79000 },
      ],
    },
    {
      name: 'Eko Pleated Ankara Column Dress',
      slug: 'eko-ankara-column-dress',
      subtitle: 'Tonal jacquard knife-pleated eveningwear',
      description:
        'A sculptural study in restraint. Woven with a subtle tonal Ankara wax-print jacquard visible only in shifting light, micro-pleated by hand to create architectural drape that elongates the silhouette without ornament.',
      fabricOrigin: 'Ankara Jacquard — Lagos, Nigeria',
      careInstructions: 'Specialist dry clean only. Do not press pleats directly.',
      featured: true,
      isBespokeAvailable: true,
      leadTimeDays: 10,
      categorySlug: 'ready-to-wear',
      collectionSlug: 'accra-form',
      sizingChartJson: STANDARD_SIZING_CHART,
      images: [
        { url: '/images/ankara-dress.jpg', alt: 'Eko Pleated Ankara Column Dress front view' },
        { url: '/images/editorial-lookbook.jpg', alt: 'Eko eveningwear editorial silhouette' },
      ],
      variants: [
        { sku: 'AN-ACD-NOI-XS', size: 'XS', color: 'Noir Jacquard', colorHex: '#000000', stock: 5, cost: 28000, price: 96000 },
        { sku: 'AN-ACD-NOI-S', size: 'S', color: 'Noir Jacquard', colorHex: '#000000', stock: 8, cost: 28000, price: 96000 },
        { sku: 'AN-ACD-NOI-M', size: 'M', color: 'Noir Jacquard', colorHex: '#000000', stock: 6, cost: 28000, price: 96000 },
        { sku: 'AN-ACD-NOI-L', size: 'L', color: 'Noir Jacquard', colorHex: '#000000', stock: 2, cost: 28000, price: 96000 },
      ],
    },
    {
      name: 'Ikoyi Bespoke Agbada Suit',
      slug: 'ikoyi-bespoke-agbada-suit',
      subtitle: 'Three-piece ceremonial wool-silk tailoring',
      description:
        'Savile Row discipline meets West African ceremony. Tailored individually from Super 130s matte black wool-silk with a sculpted tonal draped shoulder panel, concealed silk pockets, and crisp pleated trousers.',
      fabricOrigin: 'Aso-Oke & Wool-Silk — Lagos / Accra',
      careInstructions: 'Specialist luxury dry clean. Complimentary atelier pressing included.',
      featured: true,
      isBespokeAvailable: true,
      leadTimeDays: 14,
      categorySlug: 'bespoke',
      collectionSlug: 'accra-form',
      sizingChartJson: STANDARD_SIZING_CHART,
      images: [
        { url: '/images/bespoke-suit.jpg', alt: 'Ikoyi Bespoke Agbada Suit studio view' },
        { url: '/images/hero-campaign.jpg', alt: 'Atelier Noir ceremonial tailoring campaign' },
      ],
      variants: [
        { sku: 'AN-IAG-BLK-M', size: 'M', color: 'Matte Black', colorHex: '#0A0A0A', stock: 4, cost: 48000, price: 165000, compareAt: 195000 },
        { sku: 'AN-IAG-BLK-L', size: 'L', color: 'Matte Black', colorHex: '#0A0A0A', stock: 6, cost: 48000, price: 165000, compareAt: 195000 },
        { sku: 'AN-IAG-BLK-XL', size: 'XL', color: 'Matte Black', colorHex: '#0A0A0A', stock: 3, cost: 48000, price: 165000, compareAt: 195000 },
        { sku: 'AN-IAG-IVR-M', size: 'M', color: 'Obsidian / Bone Trim', colorHex: '#1D1D1F', stock: 2, cost: 52000, price: 175000 },
      ],
    },
    {
      name: 'Dakar Heavyweight Cotton Kaftan',
      slug: 'dakar-heavyweight-kaftan',
      subtitle: 'Minimalist tunic with tonal geometric embroidery',
      description:
        'Relaxed yet architecturally grounded, tailored from 320gsm long-staple cotton-linen with a structured mandarin collar, concealed French placket, and subtle tonal hand-guided geometric chest embroidery.',
      fabricOrigin: 'Organic Cotton-Linen — Dakar, Senegal',
      careInstructions: 'Cold gentle wash or dry clean. Reshape and air dry flat.',
      featured: false,
      isBespokeAvailable: true,
      leadTimeDays: 4,
      categorySlug: 'bespoke',
      collectionSlug: 'indigo-noire',
      sizingChartJson: STANDARD_SIZING_CHART,
      images: [
        { url: '/images/mens-kaftan.jpg', alt: 'Dakar Heavyweight Cotton Kaftan front view' },
        { url: '/images/adire-coat.jpg', alt: 'Dakar tonal textile detail' },
      ],
      variants: [
        { sku: 'AN-DKK-BLK-S', size: 'S', color: 'Deep Noir', colorHex: '#111111', stock: 16, cost: 11000, price: 42000 },
        { sku: 'AN-DKK-BLK-M', size: 'M', color: 'Deep Noir', colorHex: '#111111', stock: 20, cost: 11000, price: 42000 },
        { sku: 'AN-DKK-BLK-L', size: 'L', color: 'Deep Noir', colorHex: '#111111', stock: 12, cost: 11000, price: 42000 },
        { sku: 'AN-DKK-BLK-XL', size: 'XL', color: 'Deep Noir', colorHex: '#111111', stock: 5, cost: 11000, price: 42000 },
      ],
    },
    {
      name: 'Bonwire Hand-Loomed Kente Stole',
      slug: 'bonwire-kente-stole',
      subtitle: 'Narrow-strip silk-cotton archive textile',
      description:
        'Woven over 48 hours on traditional double-heddle looms in Bonwire, Ghana. Rendered exclusively in raw silk obsidian and unbleached ivory yarns with hand-knotted fringe finishing.',
      fabricOrigin: 'Kente — Bonwire, Ghana',
      careInstructions: 'Dry clean only. Fold flat inside supplied cotton archival bag.',
      featured: true,
      isBespokeAvailable: false,
      leadTimeDays: 2,
      categorySlug: 'textiles',
      collectionSlug: 'monolith-01',
      sizingChartJson: null,
      images: [
        { url: '/images/textile-scarf.jpg', alt: 'Bonwire Hand-Loomed Kente Stole folded studio view' },
        { url: '/images/artisan-story.jpg', alt: 'Bonwire weaving loom craft detail' },
      ],
      variants: [
        { sku: 'AN-BKS-MON-OS', size: 'ONE SIZE', color: 'Obsidian / Ivory', colorHex: '#1D1D1F', stock: 24, cost: 8500, price: 32000 },
        { sku: 'AN-BKS-CHR-OS', size: 'ONE SIZE', color: 'Slate / Chalk', colorHex: '#6E6E73', stock: 14, cost: 8500, price: 32000 },
      ],
    },
    {
      name: 'Nairobi Sculpted Chelsea Boot',
      slug: 'nairobi-chelsea-boot',
      subtitle: 'Vegetable-tanned full-grain calfskin',
      description:
        'Goodyear-welted in East Africa using high-density vegetable-tanned full-grain leather. Built on an architectural custom lug outsole with tonal elastic gussets and seamless single-piece vamp construction.',
      fabricOrigin: 'Leathercraft — Nairobi, Kenya',
      careInstructions: 'Brush clean and nourish with neutral beeswax balm.',
      featured: false,
      isBespokeAvailable: false,
      leadTimeDays: 3,
      categorySlug: 'footwear',
      collectionSlug: 'monolith-01',
      sizingChartJson: FOOTWEAR_SIZING_CHART,
      images: [
        { url: '/images/footwear-boot.jpg', alt: 'Nairobi Sculpted Chelsea Boot side profile' },
      ],
      variants: [
        { sku: 'AN-NCB-BLK-40', size: '40', color: 'Matte Black', colorHex: '#000000', stock: 6, cost: 16500, price: 58000 },
        { sku: 'AN-NCB-BLK-41', size: '41', color: 'Matte Black', colorHex: '#000000', stock: 9, cost: 16500, price: 58000 },
        { sku: 'AN-NCB-BLK-42', size: '42', color: 'Matte Black', colorHex: '#000000', stock: 4, cost: 16500, price: 58000 },
        { sku: 'AN-NCB-BLK-43', size: '43', color: 'Matte Black', colorHex: '#000000', stock: 7, cost: 16500, price: 58000 },
        { sku: 'AN-NCB-BLK-44', size: '44', color: 'Matte Black', colorHex: '#000000', stock: 2, cost: 16500, price: 58000 },
      ],
    },
    {
      name: 'Cape Town Monolith Tote & Cuff Set',
      slug: 'cape-town-monolith-tote',
      subtitle: 'Structured calfskin carryall with oxidized brass cuff',
      description:
        'A collector pairing featuring our rigid architectural tote constructed from double-faced calfskin with hand-painted matte edges, accompanied by a sand-cast blackened brass wrist cuff forged by independent artisans.',
      fabricOrigin: 'Leather & Brass — Cape Town, South Africa',
      careInstructions: 'Store stuffed with acid-free tissue inside dust bag.',
      featured: true,
      isBespokeAvailable: false,
      leadTimeDays: 2,
      categorySlug: 'accessories',
      collectionSlug: 'accra-form',
      sizingChartJson: null,
      images: [
        { url: '/images/accessories-leather.jpg', alt: 'Cape Town Monolith Tote and oxidized brass cuff' },
      ],
      variants: [
        { sku: 'AN-CTM-BLK-OS', size: 'ONE SIZE', color: 'Noir Calfskin', colorHex: '#000000', stock: 10, cost: 19000, price: 64000, compareAt: 74000 },
        { sku: 'AN-CTM-SLV-OS', size: 'ONE SIZE', color: 'Graphite / Pewter', colorHex: '#3A3A3C', stock: 3, cost: 19000, price: 64000 },
      ],
    },
    {
      name: 'Marrakech Architectural Linen Robe Coat',
      slug: 'marrakech-linen-robe-coat',
      subtitle: 'Unlined wide-lapel travel outerwear',
      description:
        'Engineered for effortless transition between climates. Woven from crisp dry-hand North African linen with dropped shoulders, deep welt pockets, and a removable double-stitched sash belt.',
      fabricOrigin: 'Dry-Hand Linen — Marrakech, Morocco',
      careInstructions: 'Dry clean or cold delicate wash.',
      featured: false,
      isBespokeAvailable: true,
      leadTimeDays: 5,
      categorySlug: 'ready-to-wear',
      collectionSlug: 'indigo-noire',
      sizingChartJson: STANDARD_SIZING_CHART,
      images: [
        { url: '/images/adire-coat.jpg', alt: 'Marrakech Architectural Linen Robe Coat' },
        { url: '/images/mens-kaftan.jpg', alt: 'Detail of unlined linen drape' },
      ],
      variants: [
        { sku: 'AN-MLR-OBS-S', size: 'S', color: 'Obsidian', colorHex: '#121212', stock: 7, cost: 15000, price: 54000 },
        { sku: 'AN-MLR-OBS-M', size: 'M', color: 'Obsidian', colorHex: '#121212', stock: 11, cost: 15000, price: 54000 },
        { sku: 'AN-MLR-OBS-L', size: 'L', color: 'Obsidian', colorHex: '#121212', stock: 5, cost: 15000, price: 54000 },
      ],
    },
    {
      name: 'Volta Geometric Jacquard Trouser',
      slug: 'volta-jacquard-trouser',
      subtitle: 'Double-pleated wide-leg tailoring',
      description:
        'Fluid wide-leg trousers tailored from crisp tropical wool blended with micro-woven Kente border taping hidden neatly along the inner waistband and turned cuff.',
      fabricOrigin: 'Tropical Wool & Kente Trim — Accra, Ghana',
      careInstructions: 'Dry clean only. Press with cloth barrier.',
      featured: false,
      isBespokeAvailable: true,
      leadTimeDays: 4,
      categorySlug: 'ready-to-wear',
      collectionSlug: 'monolith-01',
      sizingChartJson: STANDARD_SIZING_CHART,
      images: [
        { url: '/images/bespoke-suit.jpg', alt: 'Volta Geometric Jacquard Trouser silhouette' },
      ],
      variants: [
        { sku: 'AN-VJT-BLK-S', size: 'S', color: 'Jet Black', colorHex: '#050505', stock: 14, cost: 11500, price: 41000 },
        { sku: 'AN-VJT-BLK-M', size: 'M', color: 'Jet Black', colorHex: '#050505', stock: 16, cost: 11500, price: 41000 },
        { sku: 'AN-VJT-BLK-L', size: 'L', color: 'Jet Black', colorHex: '#050505', stock: 9, cost: 11500, price: 41000 },
        { sku: 'AN-VJT-BLK-XL', size: 'XL', color: 'Jet Black', colorHex: '#050505', stock: 4, cost: 11500, price: 41000 },
      ],
    },
    {
      name: 'Ségou Mudcloth Archive Runner',
      slug: 'segou-mudcloth-runner',
      subtitle: 'Limited-edition numbered textile panel',
      description:
        'An heirloom interior and styling textile crafted from hand-spun Malian cotton strips joined seamlessly by hand and inscribed with classical geometric iconography. Each piece arrives numbered with provenance card.',
      fabricOrigin: 'Bogolan — Ségou, Mali',
      careInstructions: 'Air gently in shade. Specialist textile conservation recommended.',
      featured: false,
      isBespokeAvailable: false,
      leadTimeDays: 2,
      categorySlug: 'textiles',
      collectionSlug: 'indigo-noire',
      sizingChartJson: null,
      images: [
        { url: '/images/textile-scarf.jpg', alt: 'Ségou Mudcloth Archive Runner texture' },
        { url: '/images/bogolan-jacket.jpg', alt: 'Bogolan geometric pigment closeup' },
      ],
      variants: [
        { sku: 'AN-SMR-ASH-OS', size: 'ONE SIZE', color: 'Ash / Carbon', colorHex: '#2C2C2E', stock: 8, cost: 9200, price: 36000 },
      ],
    },
  ];

  const createdVariants: Record<string, { id: string; productId: string; price: number; sku: string; productName: string; size: string; color: string; imageUrl: string }> = {};

  for (const p of productSpecs) {
    const existing = await prisma.product.findUnique({ where: { slug: p.slug } });
    if (existing) {
      const existingVars = await prisma.productVariant.findMany({ where: { productId: existing.id } });
      for (const v of existingVars) {
        createdVariants[v.sku] = {
          id: v.id,
          productId: existing.id,
          price: v.retailPriceCents,
          sku: v.sku,
          productName: p.name,
          size: v.size,
          color: v.color,
          imageUrl: p.images[0]?.url || '',
        };
      }
      continue;
    }

    const created = await prisma.product.create({
      data: {
        name: p.name,
        slug: p.slug,
        subtitle: p.subtitle,
        description: p.description,
        fabricOrigin: p.fabricOrigin,
        careInstructions: p.careInstructions,
        status: 'ACTIVE',
        featured: p.featured,
        isBespokeAvailable: p.isBespokeAvailable,
        leadTimeDays: p.leadTimeDays,
        categoryId: categories[p.categorySlug],
        collectionId: collections[p.collectionSlug],
        sizingChartJson: p.sizingChartJson,
        images: {
          create: p.images.map((img, i) => ({ url: img.url, alt: img.alt, sortOrder: i })),
        },
        variants: {
          create: p.variants.map((v) => ({
            sku: v.sku,
            size: v.size,
            color: v.color,
            colorHex: v.colorHex,
            stockCount: v.stock,
            lowStockThreshold: 5,
            costPriceCents: v.cost,
            retailPriceCents: v.price,
            compareAtPriceCents: v.compareAt ?? null,
          })),
        },
      },
      include: { variants: true },
    });

    for (const v of created.variants) {
      createdVariants[v.sku] = {
        id: v.id,
        productId: created.id,
        price: v.retailPriceCents,
        sku: v.sku,
        productName: p.name,
        size: v.size,
        color: v.color,
        imageUrl: p.images[0]?.url || '',
      };

      await prisma.stockAuditLog.create({
        data: {
          variantId: v.id,
          actorId: admin.id,
          actorEmail: admin.email,
          delta: v.stockCount,
          previousStock: 0,
          newStock: v.stockCount,
          reason: 'Initial archive stock load',
        },
      });
    }

    // Seed verified reviews for featured products
    if (p.featured) {
      await prisma.review.createMany({
        data: [
          {
            productId: created.id,
            userId: customer.id,
            authorName: 'Zara D.',
            rating: 5,
            title: 'Extraordinary construction',
            body: 'The weight and weave feel genuinely museum-grade. Clean tailoring with zero unnecessary ornament — exactly what monochrome African luxury should be.',
            verifiedPurchase: true,
          },
          {
            productId: created.id,
            userId: secondCustomer.id,
            authorName: 'Kwame B.',
            rating: 5,
            title: 'Subtle heritage, effortless silhouette',
            body: 'Delivered to Accra within 48 hours in impeccable archival packaging. Fits true to size with refined drape.',
            verifiedPurchase: true,
          },
        ],
      });
    }
  }

  // 5. Promo Codes
  const promos = [
    {
      code: 'NOIR10',
      description: '10% private welcome privilege',
      discountType: 'PERCENTAGE',
      discountValue: 10,
      minOrderCents: 20000,
      maxUses: 500,
      active: true,
    },
    {
      code: 'ATELIER100',
      description: '$100 off orders above $600',
      discountType: 'FIXED_CENTS',
      discountValue: 10000,
      minOrderCents: 60000,
      maxUses: 150,
      active: true,
    },
    {
      code: 'MONOLITH15',
      description: '15% off Monolith 01 capsule drop',
      discountType: 'PERCENTAGE',
      discountValue: 15,
      minOrderCents: 40000,
      maxUses: 200,
      active: true,
    },
  ];

  for (const promo of promos) {
    await prisma.promoCode.upsert({
      where: { code: promo.code },
      update: {},
      create: promo,
    });
  }

  // 6. Homepage Editorial Slots
  const slots = [
    {
      key: 'HERO_PRIMARY',
      title: 'Monolith 01.',
      subtitle: 'African Heritage. Architectural Form.',
      ctaLabel: 'Explore the Collection',
      ctaHref: '/collections?collection=monolith-01',
      imageUrl: '/images/hero-campaign.jpg',
      productSlug: 'kumasi-kente-blazer',
      sortOrder: 1,
      active: true,
    },
    {
      key: 'EDITORIAL_BANNER',
      title: 'Indigo Noire.',
      subtitle: 'Hand-dyed Adire linen, stripped to pure shadow and light.',
      ctaLabel: 'Shop Indigo Noire',
      ctaHref: '/collections?collection=indigo-noire',
      imageUrl: '/images/editorial-lookbook.jpg',
      productSlug: 'abeokuta-adire-trench',
      sortOrder: 2,
      active: true,
    },
    {
      key: 'ARTISAN_STORY',
      title: 'Woven in Kumasi. Tailored for Everywhere.',
      subtitle:
        'Each Kente jacquard and Bogolan panel begins at a family-owned loom across West Africa, preserving centuries of geometric language within stark contemporary proportions.',
      ctaLabel: 'Discover Our Craft',
      ctaHref: '/collections?category=textiles',
      imageUrl: '/images/artisan-story.jpg',
      sortOrder: 3,
      active: true,
    },
  ];

  for (const slot of slots) {
    await prisma.homepageSlot.upsert({
      where: { key: slot.key },
      update: slot,
      create: slot,
    });
  }

  // 7. Seed Historical Orders for realistic Admin KPIs & Account Timeline
  const orderCount = await prisma.order.count();
  if (orderCount === 0) {
    const sampleOrders = [
      {
        orderNumber: 'AN-2026-1001',
        userId: customer.id,
        email: customer.email,
        status: 'DELIVERED',
        paymentStatus: 'PAID',
        paymentProvider: 'STRIPE',
        currency: 'USD',
        exchangeRate: 1,
        sku: 'AN-KBL-BLK-M',
        qty: 1,
        shippingCents: 0,
        taxDutyCents: 7120,
        daysAgo: 18,
        carrier: 'DHL Express',
        tracking: 'DHL9042817263',
        addr: { fullName: 'Zara Diallo', line1: '14 Mount Street', city: 'London', country: 'United Kingdom', postalCode: 'W1K 2TH', phone: '+44 7700 900123' },
      },
      {
        orderNumber: 'AN-2026-1002',
        userId: secondCustomer.id,
        email: secondCustomer.email,
        status: 'SHIPPED',
        paymentStatus: 'PAID',
        paymentProvider: 'PAYSTACK',
        currency: 'GHS',
        exchangeRate: 15.4,
        sku: 'AN-IAG-BLK-L',
        qty: 1,
        shippingCents: 2500,
        taxDutyCents: 13200,
        daysAgo: 6,
        carrier: 'DHL Express',
        tracking: 'DHL9049982114',
        addr: { fullName: 'Kwame Boateng', line1: '12 Cantonments Rd', city: 'Accra', country: 'Ghana', postalCode: 'GA-039', phone: '+233 20 555 0198' },
      },
      {
        orderNumber: 'AN-2026-1003',
        userId: customer.id,
        email: customer.email,
        status: 'PROCESSING',
        paymentStatus: 'PAID',
        paymentProvider: 'STRIPE',
        currency: 'USD',
        exchangeRate: 1,
        sku: 'AN-CTM-BLK-OS',
        qty: 1,
        shippingCents: 4500,
        taxDutyCents: 5120,
        daysAgo: 2,
        carrier: 'DHL Worldwide',
        tracking: null,
        addr: { fullName: 'Zara Diallo', line1: '28 Bourdillon Road', city: 'Lagos', country: 'Nigeria', postalCode: '101233', phone: '+234 809 555 0144' },
      },
      {
        orderNumber: 'AN-2026-1004',
        userId: secondCustomer.id,
        email: secondCustomer.email,
        status: 'PAID',
        paymentStatus: 'PAID',
        paymentProvider: 'FLUTTERWAVE',
        currency: 'NGN',
        exchangeRate: 1580,
        sku: 'AN-BGJ-BON-M',
        qty: 2,
        shippingCents: 0,
        taxDutyCents: 11040,
        daysAgo: 1,
        carrier: 'DHL Express',
        tracking: null,
        addr: { fullName: 'Kwame Boateng', line1: '12 Cantonments Rd', city: 'Accra', country: 'Ghana', postalCode: 'GA-039', phone: '+233 20 555 0198' },
      },
      {
        orderNumber: 'AN-2026-1005',
        userId: null,
        email: 'elena.voss@collector.ch',
        status: 'DELIVERED',
        paymentStatus: 'PAID',
        paymentProvider: 'STRIPE',
        currency: 'EUR',
        exchangeRate: 0.92,
        sku: 'AN-ACD-NOI-S',
        qty: 1,
        shippingCents: 4500,
        taxDutyCents: 7680,
        daysAgo: 12,
        carrier: 'DHL Express',
        tracking: 'DHL9041122039',
        addr: { fullName: 'Elena Voss', line1: 'Bahnhofstrasse 42', city: 'Zurich', country: 'Switzerland', postalCode: '8001', phone: '+41 44 555 0101' },
      },
    ];

    for (const o of sampleOrders) {
      const v = createdVariants[o.sku];
      if (!v) continue;
      const subtotal = v.price * o.qty;
      const total = subtotal + o.shippingCents + o.taxDutyCents;
      const createdAt = new Date(Date.now() - o.daysAgo * 86400000);

      await prisma.order.create({
        data: {
          orderNumber: o.orderNumber,
          userId: o.userId,
          email: o.email,
          status: o.status,
          paymentStatus: o.paymentStatus,
          paymentProvider: o.paymentProvider,
          currency: o.currency,
          exchangeRate: o.exchangeRate,
          subtotalCents: subtotal,
          discountCents: 0,
          shippingCents: o.shippingCents,
          taxDutyCents: o.taxDutyCents,
          totalCents: total,
          shippingMethod: o.shippingCents === 4500 ? 'DHL_WORLDWIDE' : o.shippingCents === 2500 ? 'EXPRESS' : 'STANDARD',
          carrier: o.carrier,
          trackingNumber: o.tracking,
          shippingAddressJson: JSON.stringify(o.addr),
          createdAt,
          items: {
            create: {
              productId: v.productId,
              variantId: v.id,
              productName: v.productName,
              sku: v.sku,
              size: v.size,
              color: v.color,
              unitPriceCents: v.price,
              quantity: o.qty,
              imageUrl: v.imageUrl,
            },
          },
          events: {
            create: [
              { status: 'PAID', message: `Order confirmed via ${o.paymentProvider}`, actorEmail: o.email, createdAt },
              ...(o.status === 'SHIPPED' || o.status === 'DELIVERED'
                ? [{ status: 'SHIPPED', message: `Dispatched with ${o.carrier} (${o.tracking})`, actorEmail: staff.email, createdAt: new Date(createdAt.getTime() + 86400000) }]
                : []),
              ...(o.status === 'DELIVERED'
                ? [{ status: 'DELIVERED', message: 'Signed delivery confirmed', actorEmail: 'system@ateliernoir.luxury', createdAt: new Date(createdAt.getTime() + 3 * 86400000) }]
                : []),
            ],
          },
        },
      });
    }

    // Seed one wishlist item for demo customer
    const featuredProduct = await prisma.product.findUnique({ where: { slug: 'abeokuta-adire-trench' } });
    if (featuredProduct) {
      await prisma.wishlistItem.upsert({
        where: { userId_productId: { userId: customer.id, productId: featuredProduct.id } },
        update: {},
        create: { userId: customer.id, productId: featuredProduct.id },
      });
    }
  }

  console.log('Seed complete.');
  console.log('Demo Accounts:');
  console.log('  ADMIN    : admin@ateliernoir.luxury / AtelierAdmin2026!');
  console.log('  STAFF    : staff@ateliernoir.luxury / AtelierStaff2026!');
  console.log('  CUSTOMER : collector@ateliernoir.luxury / AtelierGuest2026!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
