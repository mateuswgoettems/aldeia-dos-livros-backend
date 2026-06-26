import { PublicationType } from '@prisma/client';
import { toPublicationTypeObject } from './publication-type.mapper';

describe('toPublicationTypeObject', () => {
  const now = new Date('2026-01-01T00:00:00.000Z');

  it('maps public fields and drops soft-delete metadata', () => {
    const entity: PublicationType = {
      id: 3,
      description: 'Book',
      createdAt: now,
      updatedAt: now,
      deletedAt: new Date(),
    };

    const result = toPublicationTypeObject(entity);

    expect(result).toEqual({
      id: 3,
      description: 'Book',
      createdAt: now,
      updatedAt: now,
    });
    expect(result).not.toHaveProperty('deletedAt');
  });
});
