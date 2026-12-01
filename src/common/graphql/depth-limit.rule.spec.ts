import { buildSchema, parse, validate } from 'graphql';
import { depthLimit, resolveMaxDepth } from './depth-limit.rule';

const schema = buildSchema(`
  type Publication { id: Int!, title: String!, copies: [Copy!]! }
  type Copy { id: Int!, publication: Publication! }
  type Query { publications: [Publication!]! }
`);

function errorsFor(query: string, maxDepth = 3): string[] {
  return validate(schema, parse(query), [depthLimit(maxDepth)]).map(
    (error) => error.message,
  );
}

describe('depthLimit', () => {
  it('accepts a query at the limit', () => {
    // publications → copies → id
    expect(errorsFor('{ publications { copies { id } } }')).toEqual([]);
  });

  it('rejects a query one level past the limit', () => {
    const errors = errorsFor(
      '{ publications { copies { publication { title } } } }',
    );

    expect(errors).toHaveLength(1);
    expect(errors[0]).toMatch(/4 levels deep.*maximum is 3/);
  });

  it('counts the levels a fragment adds', () => {
    const errors = errorsFor(`
      { publications { ...deep } }
      fragment deep on Publication { copies { publication { title } } }
    `);

    expect(errors).toHaveLength(1);
  });

  it('counts an inline fragment without charging a level for it', () => {
    expect(
      errorsFor('{ publications { ... on Publication { copies { id } } } }'),
    ).toEqual([]);
  });

  it('survives a fragment cycle instead of recursing forever', () => {
    // A cyclic fragment is invalid GraphQL and the standard rules reject it;
    // this rule only has to stop counting rather than recurse forever. It
    // measures publications → copies → publication and stops at the repeat.
    const cyclic = `
      { publications { ...a } }
      fragment a on Publication { copies { publication { ...a } } }
    `;

    expect(errorsFor(cyclic, 3)).toEqual([]);
    expect(errorsFor(cyclic, 2)).toHaveLength(1);
  });

  it('leaves introspection alone', () => {
    // Deeper than any limit worth setting, and gated by GRAPHQL_INTROSPECTION
    // rather than by depth.
    const errors = errorsFor(
      '{ __schema { types { fields { type { ofType { ofType { name } } } } } } }',
      3,
    );

    expect(errors).toEqual([]);
  });

  it('names the operation type it refused', () => {
    const errors = validate(
      buildSchema('type Query { a: Int! }\ntype Mutation { touch: Int! }'),
      parse('mutation { touch }'),
      [depthLimit(0)],
    );

    expect(errors[0].message).toMatch(/^Mutation is 1 level deep/);
  });

  it('expands a fragment once however many times it is spread', () => {
    // Each fragment spreads the next one twice. Expanding them naively is
    // 2^levels traversals, so a document this small could hold validation
    // for seconds — a cheaper denial of service than the queries the rule
    // is meant to refuse.
    const levels = 24;
    const fragments = Array.from({ length: levels }, (_, i) =>
      i === levels - 1
        ? `fragment f${i} on Publication { title }`
        : `fragment f${i} on Publication { copies { publication { ...f${i + 1} ...f${i + 1} } } }`,
    ).join('\n');

    const started = Date.now();
    const errors = validate(
      schema,
      parse(`{ publications { ...f0 } }\n${fragments}`),
      [depthLimit(5)],
    );

    expect(errors).toHaveLength(1);
    expect(Date.now() - started).toBeLessThan(1000);
  });

  it('reports each operation in the document on its own', () => {
    const errors = errorsFor(`
      query ok { publications { copies { id } } }
      query tooDeep { publications { copies { publication { title } } } }
    `);

    expect(errors).toHaveLength(1);
  });
});

describe('resolveMaxDepth', () => {
  it('reads a positive integer', () => {
    expect(resolveMaxDepth('6')).toBe(6);
  });

  it('falls back to the default when unset', () => {
    expect(resolveMaxDepth(undefined)).toBe(10);
    expect(resolveMaxDepth('')).toBe(10);
  });

  it.each(['ten', '0', '-3', '2.5', 'Infinity'])(
    'refuses to start on %p instead of leaving the guard off',
    (value) => {
      // parseInt('ten') is NaN, and `depth > NaN` is false — the rule would
      // accept every query while looking configured.
      expect(() => resolveMaxDepth(value)).toThrow(/GRAPHQL_MAX_DEPTH/);
    },
  );
});
