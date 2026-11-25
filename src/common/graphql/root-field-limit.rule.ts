import {
  ASTVisitor,
  FragmentDefinitionNode,
  GraphQLError,
  Kind,
  SelectionSetNode,
  ValidationContext,
  ValidationRule,
} from 'graphql';

const DEFAULT_MAX_ROOT_FIELDS = 20;

/** Bad input stops the app instead of silently disabling the guard. */
export function resolveMaxRootFields(raw: string | undefined): number {
  if (!raw?.trim()) return DEFAULT_MAX_ROOT_FIELDS;

  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed < 1) {
    throw new Error(
      `GRAPHQL_MAX_ROOT_FIELDS must be a positive integer, got "${raw}"`,
    );
  }
  return parsed;
}

function countFields(
  selectionSet: SelectionSetNode,
  fragments: Map<string, FragmentDefinitionNode>,
  seen: Set<string>,
): number {
  let count = 0;
  for (const selection of selectionSet.selections) {
    if (selection.kind === Kind.FIELD) {
      if (!selection.name.value.startsWith('__')) count++;
    } else if (selection.kind === Kind.INLINE_FRAGMENT) {
      count += countFields(selection.selectionSet, fragments, seen);
    } else {
      const name = selection.name.value;
      // Each fragment once: guards against cycles and exponential spreads.
      if (seen.has(name)) continue;
      seen.add(name);
      const fragment = fragments.get(name);
      if (fragment)
        count += countFields(fragment.selectionSet, fragments, seen);
    }
  }
  return count;
}

/**
 * Refuses operations selecting more than `max` root fields. depthLimit
 * measures depth, not width: hundreds of aliases of one list query pass it
 * and each fires several database queries.
 */
export function rootFieldLimit(max: number): ValidationRule {
  return (context: ValidationContext): ASTVisitor => ({
    OperationDefinition(operation) {
      const fragments = new Map<string, FragmentDefinitionNode>();
      for (const definition of context.getDocument().definitions) {
        if (definition.kind === Kind.FRAGMENT_DEFINITION) {
          fragments.set(definition.name.value, definition);
        }
      }

      const count = countFields(operation.selectionSet, fragments, new Set());
      if (count > max) {
        context.reportError(
          new GraphQLError(
            `Query selects ${count} root fields; the maximum is ${max}.`,
            { nodes: [operation] },
          ),
        );
      }
    },
  });
}
