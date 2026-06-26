import { Author } from '@prisma/client';
import { toAuthorObject } from './author.mapper';

describe('toAuthorObject', () => {
  const now = new Date('2026-01-01T00:00:00.000Z');

  it('maps public fields and drops soft-delete metadata', () => {
    const entity: Author = {
      id: 5,
      name: 'Jorge Amado',
      createdAt: now,
      updatedAt: now,
      deletedAt: new Date(),
    };

    const result = toAuthorObject(entity);

    expect(result).toEqual({
      id: 5,
      name: 'Jorge Amado',
      createdAt: now,
      updatedAt: now,
    });
    expect(result).not.toHaveProperty('deletedAt');
  });
});
