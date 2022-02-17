/* eslint-disable */
import { createConnection, EntitySchema } from 'typeorm';

type Entity = Function | string | EntitySchema<any>;

export async function createMemDB(entities: Entity[]) {
  return createConnection({
    // name: 'testdb',
    type: 'postgres',
    host: '144.22.240.142',
    port: 5431,
    username: 'nestjs',
    password: 'IrishCoffe@21',
    database: 'library_tests',
    entities,
    dropSchema: true,
    synchronize: true,
    logging: false,
  });
}
