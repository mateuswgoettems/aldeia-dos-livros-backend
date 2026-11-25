import { buildSchema, parse, validate } from 'graphql';
import { resolveMaxRootFields, rootFieldLimit } from './root-field-limit.rule';

const schema = buildSchema(`
  type Query { a: Int, b: Int, c: Int }
`);

function errorsFor(query: string, max = 2): string[] {
  return validate(schema, parse(query), [rootFieldLimit(max)]).map(
    (error) => error.message,
  );
}

describe('rootFieldLimit', () => {
  it('accepts a query at the limit', () => {
    expect(errorsFor('{ a b }')).toEqual([]);
  });

  it('counts every alias as a field', () => {
    expect(errorsFor('{ x: a y: a z: a }')).toEqual([
      'Query selects 3 root fields; the maximum is 2.',
    ]);
  });

  it('counts fields hidden in fragments and inline fragments', () => {
    expect(
      errorsFor('{ a ...f } fragment f on Query { b ... on Query { c } }'),
    ).toHaveLength(1);
  });

  it('ignores __typename and introspection', () => {
    expect(errorsFor('{ a b __typename __schema { types { name } } }')).toEqual(
      [],
    );
  });

  it('survives a fragment cycle', () => {
    const doc = '{ ...f } fragment f on Query { a ...f }';
    expect(() => errorsFor(doc, 5)).not.toThrow();
  });

  it('defaults to 20 and rejects bad values', () => {
    expect(resolveMaxRootFields(undefined)).toBe(20);
    expect(resolveMaxRootFields('5')).toBe(5);
    for (const bad of ['0', '-1', '1.5', 'abc']) {
      expect(() => resolveMaxRootFields(bad)).toThrow(
        /GRAPHQL_MAX_ROOT_FIELDS/,
      );
    }
  });
});
