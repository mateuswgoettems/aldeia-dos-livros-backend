import { PaginationInput } from './pagination.input';

export function toPrismaSkipTake(pagination?: PaginationInput) {
  const page = pagination?.page ?? 1;
  const limit = pagination?.limit ?? 20;
  return { skip: (page - 1) * limit, take: limit };
}

export function toPaginatedResult<T>(
  items: T[],
  total: number,
  pagination?: PaginationInput,
) {
  const limit = pagination?.limit ?? 20;
  const page = pagination?.page ?? 1;
  return { items, total, page, totalPages: Math.ceil(total / limit) };
}
