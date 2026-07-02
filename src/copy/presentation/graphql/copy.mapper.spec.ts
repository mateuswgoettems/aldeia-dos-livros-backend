import { Copy, CopyStatus, Publication } from '@prisma/client';
import { toCopyObject } from './copy.mapper';

describe('toCopyObject', () => {
  const now = new Date('2026-01-01T00:00:00.000Z');

  const entity: Copy = {
    id: 11,
    code: '00011',
    status: CopyStatus.AVAILABLE,
    publicationId: 2,
    createdAt: now,
    updatedAt: now,
    deletedAt: new Date(),
  };

  it('maps public fields and drops soft-delete metadata', () => {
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

  it('maps the nested publication when the relation is included', () => {
    const publication: Publication = {
      id: 2,
      title: 'Dom Casmurro',
      publicationYear: 1899,
      isbn: null,
      publisher: null,
      edition: null,
      coverUrl: null,
      publicationTypeId: 1,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };

    const result = toCopyObject({ ...entity, publication });

    expect(result.publication?.id).toBe(2);
    expect(result.publication?.title).toBe('Dom Casmurro');
  });

  it('leaves publication undefined when the relation is not loaded', () => {
    const result = toCopyObject(entity);

    expect(result.publication).toBeUndefined();
  });
});
