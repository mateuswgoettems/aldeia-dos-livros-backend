import * as request from 'supertest';

export function gqlRequest(
  app: unknown,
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
