import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL não encontrada.");
}

const adapter = new PrismaPg({ connectionString });

const prisma = new PrismaClient({ adapter });

const products = [
  {
    name: "Tênis Urban Classic",
    slug: "tenis-urban-classic",
    description: "Tênis casual com design minimalista para o dia a dia.",
    price: "249.90",
    colors: ["Preto", "Branco"],
    images: ["/images/products/urban-classic.jpg"],
    sizes: [38, 39, 40, 41, 42, 43],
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
    sizes: [37, 38, 39, 40, 41, 42],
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
    sizes: [37, 38, 39, 40, 41, 42, 43],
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
    sizes: [38, 39, 40, 41, 42, 43],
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
    sizes: [37, 38, 39, 40, 41, 42],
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
    sizes: [38, 39, 40, 41, 42, 43, 44],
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
    sizes: [38, 39, 40, 41, 42, 43],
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
    sizes: [37, 38, 39, 40, 41, 42],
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
    sizes: [37, 38, 39, 40, 41, 42, 43],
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
    sizes: [38, 39, 40, 41, 42, 43],
    stock: 14,
    active: true,
  },
];

async function main() {
  const result = await prisma.product.createMany({
    data: products,
    skipDuplicates: true,
  });

  console.log(`${result.count} produtos cadastrados com sucesso.`);
}

main()
  .catch((error) => {
    console.error("Erro ao executar o seed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
