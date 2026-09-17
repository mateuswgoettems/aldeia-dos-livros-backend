export type EntityType = 'user' | 'operator';

export interface JwtPayload {
  sub: number;
  email: string;
  role: string;
  entityType: EntityType;
  mustChangePassword?: boolean;
  /**
   * The account's `tokenVersion` when the token was signed. Every request
   * compares it against the stored one, so bumping the column revokes the
   * tokens issued before the bump — including refresh tokens.
   */
  tokenVersion: number;
}
