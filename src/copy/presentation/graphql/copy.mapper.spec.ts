import { Copy, CopyStatus } from '@prisma/client';
import { toCopyObject } from './copy.mapper';

describe('toCopyObject', () => {
  const now = new Date('2026-01-01T00:00:00.000Z');

  it('maps public fields and drops soft-delete metadata', () => {
    const entity: Copy = {
      id: 11,
      code: '00011',
      status: CopyStatus.AVAILABLE,
      publicationId: 2,
      createdAt: now,
      updatedAt: now,
      deletedAt: new Date(),
    };

    const result = toCopyObject(entity);

    expect(result).toEqual({
      id: 11,
      code: '00011',
      status: CopyStatus.AVAILABLE,
      publicationId: 2,
      createdAt: now,
      updatedAt: now,
    });
    expect(result).not.toHaveProperty('deletedAt');
  });
});
