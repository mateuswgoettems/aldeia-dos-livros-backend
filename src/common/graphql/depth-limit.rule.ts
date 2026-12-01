import {
  ASTVisitor,
  FragmentDefinitionNode,
  GraphQLError,
  Kind,
  SelectionSetNode,
  ValidationContext,
  ValidationRule,
} from 'graphql';

type Fragments = Map<string, FragmentDefinitionNode>;

const DEFAULT_MAX_DEPTH = 10;

/**
 * A misspelt value used to become `NaN`, and `depth > NaN` is false, so the
 * guard accepted every query while looking configured. Bad input stops the
 * app instead.
 */
export function resolveMaxDepth(raw: string | undefined): number {
  if (!raw?.trim()) return DEFAULT_MAX_DEPTH;

  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed < 1) {
    throw new Error(
      `GRAPHQL_MAX_DEPTH must be a positive integer, got "${raw}"`,
    );
  }
  return parsed;
}

/**
 * How many field levels the selection set nests. Inline fragments and
 * fragment spreads are transparent: they group fields without adding a level
 * of their own, so `{ a { ...f } }` costs the same as the fields inlined.
 */
function measureDepth(
  selectionSet: SelectionSetNode,
  fragments: Fragments,
  visitedFragments: ReadonlySet<string>,
  measuredFragments: Map<string, number>,
): number {
  let deepest = 0;

  for (const selection of selectionSet.selections) {
    if (selection.kind === Kind.FIELD) {
      // Introspection is gated by GRAPHQL_INTROSPECTION, and the standard
      // introspection query is deeper than any limit worth setting on real
      // queries, so it is not measured.
      if (selection.name.value.startsWith('__')) continue;

      const below = selection.selectionSet
        ? measureDepth(
            selection.selectionSet,
            fragments,
            visitedFragments,
            measuredFragments,
          )
        : 0;
      deepest = Math.max(deepest, 1 + below);
      continue;
    }

    if (selection.kind === Kind.INLINE_FRAGMENT) {
      deepest = Math.max(
        deepest,
        measureDepth(
          selection.selectionSet,
          fragments,
          visitedFragments,
          measuredFragments,
        ),
      );
      continue;
    }

    const name = selection.name.value;
    // A fragment that reaches itself would recurse forever. GraphQL rejects
    // such a document anyway; this rule just must not hang on it first.
    if (visitedFragments.has(name)) continue;
    const fragment = fragments.get(name);
    if (!fragment) continue;

    // Measured once per fragment: a document where each fragment spreads the
    // next one twice would otherwise cost 2^n traversals, letting a request
    // of a few hundred bytes hold validation for seconds.
    let depth = measuredFragments.get(name);
    if (depth === undefined) {
      depth = measureDepth(
        fragment.selectionSet,
        fragments,
        new Set([...visitedFragments, name]),
        measuredFragments,
      );
      measuredFragments.set(name, depth);
    }

    deepest = Math.max(deepest, depth);
  }

  return deepest;
}

/**
 * Refuses queries nested deeper than `maxDepth`. The danger is a schema where
 * a type can reach itself (`Publication.copies` → `Copy.publication` → …):
 * one small request then asks for an arbitrarily large result.
 */
export function depthLimit(maxDepth: number): ValidationRule {
  return (context: ValidationContext): ASTVisitor => ({
    OperationDefinition(operation) {
      const fragments: Fragments = new Map();
      for (const definition of context.getDocument().definitions) {
        if (definition.kind === Kind.FRAGMENT_DEFINITION) {
          fragments.set(definition.name.value, definition);
        }
      }

      const depth = measureDepth(
        operation.selectionSet,
        fragments,
        new Set(),
        new Map(),
      );
      if (depth > maxDepth) {
        // Named after the operation: a deep mutation used to be reported as
        // a query.
        const kind =
          operation.operation[0].toUpperCase() + operation.operation.slice(1);
        context.reportError(
          new GraphQLError(
            `${kind} is ${depth} ${depth === 1 ? 'level' : 'levels'} deep; the maximum is ${maxDepth}.`,
            { nodes: [operation] },
          ),
        );
      }
    },
  });
}
