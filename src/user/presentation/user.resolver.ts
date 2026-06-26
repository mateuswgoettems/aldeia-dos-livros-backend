import { Args, Int, Mutation, Query, Resolver } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { UserService } from '../application/user.service';
import { UserObject } from './graphql/user.type';
import { CreateUserInput, UpdateUserInput } from './graphql/user.input';
import { GqlAuthGuard } from '../../common/guards/gql-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';

@Resolver(() => UserObject)
@UseGuards(GqlAuthGuard, RolesGuard)
export class UserResolver {
  constructor(private readonly service: UserService) {}

  @Query(() => [UserObject])
  @Roles('OPERATOR')
  users(): Promise<UserObject[]> {
    return this.service.findAll();
  }

  @Query(() => UserObject)
  @Roles('OPERATOR')
  user(@Args('id', { type: () => Int }) id: number): Promise<UserObject> {
    return this.service.findOne(id);
  }

  @Mutation(() => UserObject)
  @Roles('OPERATOR')
  createUser(@Args('input') input: CreateUserInput): Promise<UserObject> {
    return this.service.create(input);
  }

  @Mutation(() => UserObject)
  @Roles('OPERATOR')
  updateUser(
    @Args('id', { type: () => Int }) id: number,
    @Args('input') input: UpdateUserInput,
  ): Promise<UserObject> {
    return this.service.update(id, input);
  }

  @Mutation(() => Boolean)
  @Roles('OPERATOR')
  removeUser(@Args('id', { type: () => Int }) id: number): Promise<boolean> {
    return this.service.remove(id);
  }
}
