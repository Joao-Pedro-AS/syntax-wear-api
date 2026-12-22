import "dotenv/config";
import { randomBytes } from "node:crypto";
import bcrypt from "bcrypt";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL não encontrada.");
}

const adapter = new PrismaPg({ connectionString });

const prisma = new PrismaClient({ adapter });

const categories = [
  {
    name: "Tênis",
    slug: "tenis",
    description: "Tênis casuais e esportivos.",
  },
  {
    name: "Sapatos",
    slug: "sapatos",
    description: "Sapatos sociais e clássicos.",
  },
  {
    name: "Sandálias",
    slug: "sandalias",
    description: "Sandálias e calçados confortáveis.",
  },
  {
    name: "Outros",
    slug: "outros",
    description: "Produtos sem uma categoria específica.",
  },
];

const products = [
  {
    name: "Tênis Urban Classic",
    slug: "tenis-urban-classic",
    description: "Tênis casual com design minimalista para o dia a dia.",
    price: "249.90",
    colors: ["Preto", "Branco"],
    images: ["/images/products/urban-classic.jpg"],
    sizes: ["38", "39", "40", "41", "42", "43"],
    stock: 25,
    active: true,
  },
  {
    name: "Tênis Street Runner",
    slug: "tenis-street-runner",
    description: "Tênis esportivo leve e confortável para caminhadas.",
    price: "329.90",
    colors: ["Cinza", "Preto"],
    images: ["/images/products/street-runner.jpg"],
    sizes: ["37", "38", "39", "40", "41", "42"],
    stock: 18,
    active: true,
  },
  {
    name: "Tênis Essential White",
    slug: "tenis-essential-white",
    description: "Tênis branco versátil para compor diferentes looks.",
    price: "219.90",
    colors: ["Branco"],
    images: ["/images/products/essential-white.jpg"],
    sizes: ["37", "38", "39", "40", "41", "42", "43"],
    stock: 30,
    active: true,
  },
  {
    name: "Tênis Performance Pro",
    slug: "tenis-performance-pro",
    description:
      "Tênis esportivo desenvolvido para treinos e atividades físicas.",
    price: "399.90",
    colors: ["Azul", "Preto"],
    images: ["/images/products/performance-pro.jpg"],
    sizes: ["38", "39", "40", "41", "42", "43"],
    stock: 12,
    active: true,
  },
  {
    name: "Tênis Casual Vintage",
    slug: "tenis-casual-vintage",
    description: "Tênis casual com inspiração retrô e acabamento moderno.",
    price: "279.90",
    colors: ["Bege", "Marrom"],
    images: ["/images/products/casual-vintage.jpg"],
    sizes: ["37", "38", "39", "40", "41", "42"],
    stock: 20,
    active: true,
  },
  {
    name: "Sapato Social Oxford",
    slug: "sapato-social-oxford",
    description: "Sapato social clássico com acabamento elegante.",
    price: "459.90",
    colors: ["Preto", "Marrom"],
    images: ["/images/products/social-oxford.jpg"],
    sizes: ["38", "39", "40", "41", "42", "43", "44"],
    stock: 15,
    active: true,
  },
  {
    name: "Sapato Derby Premium",
    slug: "sapato-derby-premium",
    description: "Sapato masculino sofisticado para ocasiões especiais.",
    price: "499.90",
    colors: ["Preto", "Café"],
    images: ["/images/products/derby-premium.jpg"],
    sizes: ["38", "39", "40", "41", "42", "43"],
    stock: 10,
    active: true,
  },
  {
    name: "Sandália Comfort",
    slug: "sandalia-comfort",
    description: "Sandália confortável com design anatômico.",
    price: "139.90",
    colors: ["Preto", "Caramelo"],
    images: ["/images/products/sandalia-comfort.jpg"],
    sizes: ["37", "38", "39", "40", "41", "42"],
    stock: 22,
    active: true,
  },
  {
    name: "Sandália Slide Urban",
    slug: "sandalia-slide-urban",
    description: "Sandália slide moderna para momentos de lazer.",
    price: "99.90",
    colors: ["Preto", "Branco", "Cinza"],
    images: ["/images/products/slide-urban.jpg"],
    sizes: ["37", "38", "39", "40", "41", "42", "43"],
    stock: 35,
    active: true,
  },
  {
    name: "Tênis Minimal Leather",
    slug: "tenis-minimal-leather",
    description:
      "Tênis casual com visual minimalista e acabamento sofisticado.",
    price: "369.90",
    colors: ["Branco", "Preto"],
    images: ["/images/products/minimal-leather.jpg"],
    sizes: ["38", "39", "40", "41", "42", "43"],
    stock: 14,
    active: true,
  },
];

const getCategorySlug = (productSlug: string) => {
  if (productSlug.startsWith("sapato-")) {
    return "sapatos";
  }

  if (productSlug.startsWith("sandalia-")) {
    return "sandalias";
  }

  if (productSlug.startsWith("tenis-")) {
    return "tenis";
  }

  return "outros";
};

async function main() {
  const categoryIds = new Map<string, number>();

  for (const category of categories) {
    const savedCategory = await prisma.category.upsert({
      where: { slug: category.slug },
      update: {
        name: category.name,
        description: category.description,
      },
      create: category,
    });

    categoryIds.set(category.slug, savedCategory.id);
  }

  const productsWithCategories = products.map((product) => {
    const categoryId = categoryIds.get(getCategorySlug(product.slug));

    if (categoryId === undefined) {
      throw new Error(`Categoria não encontrada para o produto "${product.slug}".`);
    }

    return { ...product, categoryId };
  });

  const result = await prisma.product.createMany({
    data: productsWithCategories,
    skipDuplicates: true,
  });

  for (const product of productsWithCategories) {
    await prisma.product.update({
      where: { slug: product.slug },
      data: {
        categoryId: product.categoryId,
        sizes: product.sizes,
      },
    });
  }

  console.log(`${result.count} produtos cadastrados com sucesso.`);

  const seededOrderUser = await prisma.user.upsert({
    where: { email: "seed.orders@syntaxwear.local" },
    update: {
      firstName: "Seed",
      lastName: "Orders",
    },
    create: {
      firstName: "Seed",
      lastName: "Orders",
      email: "seed.orders@syntaxwear.local",
      passwordHash: await bcrypt.hash(randomBytes(32).toString("hex"), 10),
    },
  });

  const existingSeedOrders = await prisma.order.findMany({
    where: { userId: seededOrderUser.id },
    select: { id: true },
  });
  const existingSeedOrderIds = existingSeedOrders.map((order) => order.id);

  if (existingSeedOrderIds.length > 0) {
    await prisma.orderItem.deleteMany({
      where: { orderId: { in: existingSeedOrderIds } },
    });
    await prisma.order.deleteMany({
      where: { id: { in: existingSeedOrderIds } },
    });
  }

  const seedOrders = [
    {
      status: "PENDING" as const,
      paymentMethod: "pix",
      shippingAddress: {
        street: "Rua das Flores",
        number: "123",
        neighborhood: "Centro",
        city: "São Paulo",
        state: "SP",
        cep: "01001000",
      },
      items: [
        { productSlug: "tenis-urban-classic", quantity: 1, size: "40" },
        { productSlug: "sandalia-comfort", quantity: 2, size: "38" },
      ],
    },
    {
      status: "PAID" as const,
      paymentMethod: "credit_card",
      shippingAddress: {
        street: "Avenida Brasil",
        number: "456",
        neighborhood: "Jardim América",
        city: "Rio de Janeiro",
        state: "RJ",
        cep: "20040001",
      },
      items: [
        { productSlug: "sapato-social-oxford", quantity: 1, size: "42" },
        { productSlug: "tenis-essential-white", quantity: 1, size: "39" },
      ],
    },
    {
      status: "DELIVERED" as const,
      paymentMethod: "boleto",
      shippingAddress: {
        street: "Rua Independência",
        number: "789",
        neighborhood: "Centro",
        city: "Curitiba",
        state: "PR",
        cep: "80010000",
      },
      items: [
        { productSlug: "tenis-performance-pro", quantity: 1, size: "41" },
      ],
    },
  ];

  let seededItemsCount = 0;

  for (const seedOrder of seedOrders) {
    const orderItems = [];

    for (const item of seedOrder.items) {
      const product = await prisma.product.findUnique({
        where: { slug: item.productSlug },
      });

      if (!product) {
        throw new Error(`Produto não encontrado para o pedido: "${item.productSlug}".`);
      }

      orderItems.push({
        productId: product.id,
        price: product.price,
        quantity: item.quantity,
        size: item.size,
      });
    }

    const total = orderItems.reduce(
      (sum, item) => sum + Number(item.price) * item.quantity,
      0,
    );

    await prisma.order.create({
      data: {
        userId: seededOrderUser.id,
        total: total.toFixed(2),
        status: seedOrder.status,
        shippingAddress: seedOrder.shippingAddress,
        paymentMethod: seedOrder.paymentMethod,
        items: {
          create: orderItems,
        },
      },
    });

    seededItemsCount += orderItems.length;
  }

  console.log(
    `${seedOrders.length} ordens e ${seededItemsCount} itens de ordem cadastrados com sucesso.`,
  );
}

main()
  .catch((error) => {
    console.error("Erro ao executar o seed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
