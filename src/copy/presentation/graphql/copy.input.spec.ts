import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateCopyInput } from './copy.input';

describe('CreateCopyInput validation', () => {
  it('accepts input without status', async () => {
    const errors = await validate(
      plainToInstance(CreateCopyInput, { publicationId: 1 }),
    );
    expect(errors).toHaveLength(0);
  });

  it('rejects an invalid status', async () => {
    const errors = await validate(
      plainToInstance(CreateCopyInput, { publicationId: 1, status: 'FOO' }),
    );
    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('status');
  });
});
