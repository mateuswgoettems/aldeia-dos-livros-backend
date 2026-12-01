import { Field, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class AuthToken {
  @Field()
  accessToken: string;

  @Field()
  refreshToken: string;

  @Field()
  entityType: string;

  @Field()
  role: string;

  @Field()
  mustChangePassword: boolean;
}
