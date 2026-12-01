import { Args, Int, Mutation, Query, Resolver } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { UserService } from '../application/user.service';
import { PaginatedUsersObject, UserObject } from './graphql/user.type';
import {
  CreateUserInput,
  UpdateUserInput,
  UserFilterInput,
} from './graphql/user.input';
import { PaginationInput } from '../../common/pagination/pagination.input';
import { toUserObject } from './graphql/user.mapper';
import { GqlAuthGuard } from '../../common/guards/gql-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtPayload } from '../../auth/domain/auth-payload.interface';

@Resolver(() => UserObject)
@UseGuards(GqlAuthGuard, RolesGuard)
export class UserResolver {
  constructor(private readonly service: UserService) {}

  @Query(() => UserObject, { nullable: true })
  @UseGuards(GqlAuthGuard)
  async me(@CurrentUser() currentUser: JwtPayload): Promise<UserObject | null> {
    if (currentUser.entityType !== 'user') return null;
    return toUserObject(await this.service.findOne(currentUser.sub));
  }

  @Query(() => PaginatedUsersObject)
  @Roles('OPERATOR')
  async users(
    @Args('pagination', { type: () => PaginationInput, nullable: true })
    pagination?: PaginationInput,
    @Args('filter', { type: () => UserFilterInput, nullable: true })
    filter?: UserFilterInput,
  ): Promise<PaginatedUsersObject> {
    const result = await this.service.findAll(pagination, filter);
    return { ...result, items: result.items.map(toUserObject) };
  }

  @Query(() => UserObject)
  @Roles('OPERATOR')
  async user(@Args('id', { type: () => Int }) id: number): Promise<UserObject> {
    return toUserObject(await this.service.findOne(id));
  }

  @Mutation(() => UserObject)
  @Roles('OPERATOR')
  async createUser(@Args('input') input: CreateUserInput): Promise<UserObject> {
    return toUserObject(await this.service.create(input));
  }

  @Mutation(() => UserObject)
  @Roles('OPERATOR')
  async updateUser(
    @Args('id', { type: () => Int }) id: number,
    @Args('input') input: UpdateUserInput,
  ): Promise<UserObject> {
    return toUserObject(await this.service.update(id, input));
  }

  @Mutation(() => UserObject)
  @Roles('OPERATOR')
  async setUserActive(
    @Args('id', { type: () => Int }) id: number,
    @Args('active') active: boolean,
  ): Promise<UserObject> {
    return toUserObject(await this.service.setActive(id, active));
  }

  @Mutation(() => Boolean)
  @Roles('OPERATOR')
  removeUser(@Args('id', { type: () => Int }) id: number): Promise<boolean> {
    return this.service.remove(id);
  }
}
