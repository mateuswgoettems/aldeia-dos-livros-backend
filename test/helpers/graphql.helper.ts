import * as request from 'supertest';
import type { Server } from 'http';

export function gqlRequest(
  app: Server,
  query: string,
  variables?: Record<string, unknown>,
  token?: string,
) {
  const req = request(app)
    .post('/graphql')
    .set('Content-Type', 'application/json');

  if (token) {
    req.set('Authorization', `Bearer ${token}`);
  }

  return req.send({ query, variables });
}
