import {
  Author,
  AuthorPublication,
  AuthorRole,
  PublicationType,
} from '@prisma/client';
import {
  toPublicationObject,
  PublicationWithRelations,
} from './publication.mapper';

describe('toPublicationObject', () => {
  const now = new Date('2026-01-01T00:00:00.000Z');

  const pubType: PublicationType = {
    id: 1,
    description: 'Book',
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  };

  const author: Author = {
    id: 2,
    name: 'Ada Lovelace',
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  };

  const link: AuthorPublication & { author: Author } = {
    authorId: 2,
    publicationId: 10,
    role: AuthorRole.MAIN_AUTHOR,
    createdAt: now,
    author,
  };

  const base: PublicationWithRelations = {
    id: 10,
    title: 'Clean Code',
    publicationYear: 2008,
    isbn: null,
    publisher: null,
    edition: null,
    coverUrl: null,
    publicationTypeId: 1,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
    publicationType: pubType,
    authors: [link],
  };

  it('passes the copy counts through when the service attached them', () => {
    const result = toPublicationObject({
      ...base,
      totalCopies: 3,
      availableCopies: 1,
    });

    expect(result).toMatchObject({ totalCopies: 3, availableCopies: 1 });
  });

  it('leaves the counts undefined for a nested publication that has none', () => {
    const result = toPublicationObject(base);

    expect(result.totalCopies).toBeUndefined();
    expect(result.availableCopies).toBeUndefined();
  });

  it('flattens the N:N junction into plain authors', () => {
    const result = toPublicationObject(base);

    expect(result.authors).toHaveLength(1);
    expect(result.authors?.[0]).toEqual({
      id: 2,
      name: 'Ada Lovelace',
      createdAt: now,
      updatedAt: now,
    });
  });

  it('normalizes null isbn/publisher/edition to undefined', () => {
    const result = toPublicationObject(base);

    expect(result.isbn).toBeUndefined();
    expect(result.publisher).toBeUndefined();
    expect(result.edition).toBeUndefined();
  });

  it('maps the nested publication type', () => {
    const result = toPublicationObject(base);

    expect(result.publicationType).toEqual({
      id: 1,
      description: 'Book',
      createdAt: now,
      updatedAt: now,
    });
  });

  it('handles a publication queried without included relations', () => {
    const result = toPublicationObject({
      ...base,
      publicationType: null,
      authors: undefined,
    });

    expect(result.publicationType).toBeUndefined();
    expect(result.authors).toBeUndefined();
  });
});
