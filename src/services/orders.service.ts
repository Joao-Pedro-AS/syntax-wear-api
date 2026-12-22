import { OrderFilters, CreateOrder, UpdateOrder } from "../types";
import { prisma } from "../utils/prisma";
import { HttpError } from "../utils/http-error";

export async function getOrders(filters: OrderFilters = {}) {
  const page = filters.page || 1;
  const limit = filters.limit || 10;
  const skip = (page - 1) * limit;

  const where: any = {};

  if (filters.status) {
    where.status = filters.status;
  }

  if (filters.userId) {
    where.userId = filters.userId;
  }

  if (filters.startDate || filters.endDate) {
    where.createdAt = {};
    if (filters.startDate) {
      where.createdAt.gte = new Date(filters.startDate);
    }
    if (filters.endDate) {
      where.createdAt.lte = new Date(filters.endDate);
    }
  }

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        items: {
          include: {
            product: {
              include: {
                category: true,
              },
            },
          },
        },
      },
    }),
    prisma.order.count({ where }),
  ]);

  return {
    data: orders,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}

export async function getOrderById(id: number) {
  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      user: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          cpf: true,
          phone: true,
        },
      },
      items: {
        include: {
          product: {
            include: {
              category: true,
            },
          },
        },
      },
    },
  });

  if (!order) {
    throw new HttpError("Pedido não encontrado", 404);
  }

  return order;
}

export async function createOrder(data: CreateOrder) {
  if (data.userId !== undefined && data.userId !== null) {
    const user = await prisma.user.findUnique({
      where: { id: data.userId },
      select: { id: true },
    });

    if (!user) {
      throw new HttpError("Usuário não encontrado", 404);
    }
  }

  // 1. Buscar todos os produtos para validação
  const productIds = data.items.map((item) => item.productId);
  const products = await prisma.product.findMany({
    where: { id: { in: productIds } },
    include: { category: true },
  });

  // 2. Validar que todos os produtos existem
  if (products.length !== productIds.length) {
    const foundIds = products.map((p) => p.id);
    const missingIds = productIds.filter((id) => !foundIds.includes(id));
    throw new HttpError(
      `Produto(s) com ID ${missingIds.join(", ")} não encontrado(s)`,
      404,
    );
  }

  // 3. Criar mapa de produtos para acesso rápido
  const productMap = new Map(products.map((p) => [p.id, p]));

  // 4. Validações e cálculo de total
  let calculatedTotal = 0;

  for (const item of data.items) {
    const product = productMap.get(item.productId)!;

    // Verificar se produto está ativo
    if (!product.active) {
      throw new HttpError(`Produto ${product.name} está inativo`, 400);
    }

    // Verificar estoque disponível
    if (product.stock < item.quantity) {
      throw new HttpError(
        `Estoque insuficiente para ${product.name}. Disponível: ${product.stock}, solicitado: ${item.quantity}`,
        400,
      );
    }

    // Verificar se produto tem sizes e se size foi informado
    const productSizes = (product.sizes as any) || [];
    if (productSizes.length > 0) {
      if (!item.size) {
        throw new HttpError(
          `Produto ${product.name} requer seleção de tamanho`,
          400,
        );
      }
      if (!productSizes.includes(item.size)) {
        throw new HttpError(
          `Tamanho ${item.size} não disponível para ${product.name}`,
          400,
        );
      }
    }

    // Calcular total (usar preço atual do produto como snapshot)
    calculatedTotal += Number(product.price) * item.quantity;
  }

  // 5. Criar pedido com transação atômica
  const order = await prisma.$transaction(async (tx) => {
    // 5.1 Criar Order
    const newOrder = await tx.order.create({
      data: {
        userId: data.userId,
        total: calculatedTotal,
        status: "PENDING",
        shippingAddress: data.shippingAddress as any,
        paymentMethod: data.paymentMethod,
      },
    });

    // 5.2 Criar OrderItems com snapshot de preço
    await Promise.all(
      data.items.map((item) => {
        const product = productMap.get(item.productId)!;
        return tx.orderItem.create({
          data: {
            orderId: newOrder.id,
            productId: item.productId,
            price: product.price,
            quantity: item.quantity,
            size: item.size,
          },
        });
      }),
    );

    // 5.3 Decrementar estoque de cada produto
    await Promise.all(
      data.items.map((item) =>
        tx.product.update({
          where: { id: item.productId },
          data: { stock: { decrement: item.quantity } },
        }),
      ),
    );

    return newOrder;
  });

  return order;
}

export async function updateOrder(id: number, data: UpdateOrder) {
  // Verificar se pedido existe
  const existingOrder = await prisma.order.findUnique({
    where: { id },
  });

  if (!existingOrder) {
    throw new HttpError("Pedido não encontrado", 404);
  }

  // Atualizar pedido
  const updatedOrder = await prisma.order.update({
    where: { id },
    data: {
      status: data.status,
      shippingAddress: data.shippingAddress as any,
    },
    include: {
      user: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          cpf: true,
          phone: true,
        },
      },
      items: {
        include: {
          product: {
            include: {
              category: true,
            },
          },
        },
      },
    },
  });

  return updatedOrder;
}

export async function cancelOrder(id: number) {
  // Verificar se pedido existe
  const existingOrder = await prisma.order.findUnique({
    where: { id },
  });

  if (!existingOrder) {
    throw new HttpError("Pedido não encontrado", 404);
  }

  // Verificar se pedido já foi cancelado
  if (existingOrder.status === "CANCELLED") {
    throw new HttpError("Pedido já está cancelado", 400);
  }

  // Verificar se pedido já foi entregue
  if (existingOrder.status === "DELIVERED") {
    throw new HttpError("Não é possível cancelar um pedido já entregue", 400);
  }

  // Atualizar status para CANCELLED (sem reversão de estoque)
  const cancelledOrder = await prisma.order.update({
    where: { id },
    data: { status: "CANCELLED" },
    include: {
      user: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
        },
      },
      items: {
        include: {
          product: {
            include: {
              category: true,
            },
          },
        },
      },
    },
  });

  return cancelledOrder;
}
