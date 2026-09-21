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

/**
 * How many field levels the selection set nests. Inline fragments and
 * fragment spreads are transparent: they group fields without adding a level
 * of their own, so `{ a { ...f } }` costs the same as the fields inlined.
 */
function measureDepth(
  selectionSet: SelectionSetNode,
  fragments: Fragments,
  visitedFragments: ReadonlySet<string>,
): number {
  let deepest = 0;

  for (const selection of selectionSet.selections) {
    if (selection.kind === Kind.FIELD) {
      // Introspection is gated by GRAPHQL_INTROSPECTION, and the standard
      // introspection query is deeper than any limit worth setting on real
      // queries, so it is not measured.
      if (selection.name.value.startsWith('__')) continue;

      const below = selection.selectionSet
        ? measureDepth(selection.selectionSet, fragments, visitedFragments)
        : 0;
      deepest = Math.max(deepest, 1 + below);
      continue;
    }

    if (selection.kind === Kind.INLINE_FRAGMENT) {
      deepest = Math.max(
        deepest,
        measureDepth(selection.selectionSet, fragments, visitedFragments),
      );
      continue;
    }

    const name = selection.name.value;
    // A fragment that reaches itself would recurse forever. GraphQL rejects
    // such a document anyway; this rule just must not hang on it first.
    if (visitedFragments.has(name)) continue;
    const fragment = fragments.get(name);
    if (!fragment) continue;

    deepest = Math.max(
      deepest,
      measureDepth(
        fragment.selectionSet,
        fragments,
        new Set([...visitedFragments, name]),
      ),
    );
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

      const depth = measureDepth(operation.selectionSet, fragments, new Set());
      if (depth > maxDepth) {
        context.reportError(
          new GraphQLError(
            `Query is ${depth} levels deep; the maximum is ${maxDepth}.`,
            { nodes: [operation] },
          ),
        );
      }
    },
  });
}
