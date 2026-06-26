import { Field, Int, ObjectType } from '@nestjs/graphql';
import { UserRole } from '../../domain/user-role.enum';

@ObjectType()
export class UserObject {
  @Field(() => Int)
  id: number;

  @Field()
  cpf: string;

  @Field()
  matricula: string;

  @Field()
  active: boolean;

  @Field()
  fullName: string;

  @Field()
  username: string;

  @Field()
  email: string;

  @Field(() => UserRole)
  role: UserRole;

  @Field({ nullable: true })
  profession?: string;

  @Field({ nullable: true })
  gender?: string;

  @Field({ nullable: true })
  streetAddress?: string;

  @Field(() => Int, { nullable: true })
  addressNumber?: number;

  @Field({ nullable: true })
  neighborhood?: string;

  @Field({ nullable: true })
  uf?: string;

  @Field({ nullable: true })
  phone?: string;

  @Field()
  createdAt: Date;

  @Field()
  updatedAt: Date;
}

@ObjectType()
export class PaginatedUsersObject {
  @Field(() => [UserObject])
  items: UserObject[];

  @Field(() => Int)
  total: number;

  @Field(() => Int)
  page: number;

  @Field(() => Int)
  totalPages: number;
}
