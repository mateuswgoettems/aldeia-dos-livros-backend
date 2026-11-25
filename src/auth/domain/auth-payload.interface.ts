export type EntityType = 'user' | 'operator';

/** What the account row says about its holder, independent of any session. */
export interface AccountClaims {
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

export interface JwtPayload extends AccountClaims {
  /**
   * Session id, shared by an access/refresh pair and kept across refreshes.
   * Logging out revokes this id alone, so the account's other devices stay
   * signed in.
   */
  sid: string;
  /** Unique id of a refresh token, so each one can be redeemed only once. */
  jti?: string;
}
