import { buildSchema, parse, validate } from 'graphql';
import { depthLimit } from './depth-limit.rule';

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

  it('reports each operation in the document on its own', () => {
    const errors = errorsFor(`
      query ok { publications { copies { id } } }
      query tooDeep { publications { copies { publication { title } } } }
    `);

    expect(errors).toHaveLength(1);
  });
});
