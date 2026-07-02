export type EntityType = 'user' | 'operator';

export interface JwtPayload {
  sub: number;
  email: string;
  role: string;
  entityType: EntityType;
  mustChangePassword?: boolean;
}
