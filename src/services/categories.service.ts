import { prisma } from "../utils/prisma";
import { CategoryFilters } from "../types";


export const getCategories = async (filters: CategoryFilters = {}) => {
  const { page = 1, limit = 10, search } = filters;
  const trimmedSearch = search?.trim();
  const where = {
    active: true,
    ...(trimmedSearch
      ? {
          name: {
            contains: trimmedSearch,
            mode: "insensitive" as const,
          },
        }
      : {}),
  };
  const skip = (page - 1) * limit;

  const [categories, total] = await Promise.all([
    prisma.category.findMany({
      where,
      skip,
      take: limit,
    }),
    prisma.category.count({ where }),
  ]);

  return {
    data: categories,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
};

export const getCategoryById = async (id: number) => {
  const category = await prisma.category.findUnique({
    where: { id },
  });

  if (!category) {
    throw new Error("Categoria não encontrada");
  }

  return category;
};
