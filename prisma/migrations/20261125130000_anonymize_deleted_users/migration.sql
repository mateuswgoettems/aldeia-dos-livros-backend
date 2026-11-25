-- Data-only: anonymize users that were soft-deleted before remove() did it.
UPDATE "User"
SET "cpf" = 'del-' || "id",
    "username" = 'deleted_' || "id",
    "email" = 'deleted-' || "id" || '@anonymized.invalid',
    "fullName" = 'Removed user',
    "active" = false,
    "phone" = NULL,
    "streetAddress" = NULL,
    "addressNumber" = NULL,
    "neighborhood" = NULL,
    "uf" = NULL,
    "profession" = NULL,
    "gender" = NULL,
    "confirmationToken" = NULL,
    "recoverToken" = NULL,
    "tokenVersion" = "tokenVersion" + 1
WHERE "deletedAt" IS NOT NULL;
