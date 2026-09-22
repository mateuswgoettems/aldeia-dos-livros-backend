import { Args, Int, Mutation, Query, Resolver } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { ReturnService } from '../application/return.service';
import { ReturnObject } from './graphql/return.type';
import { PaginationInput } from '../../common/pagination/pagination.input';
import { CreateReturnInput } from './graphql/return.input';
import { toReturnObject } from './graphql/return.mapper';
import { GqlAuthGuard } from '../../common/guards/gql-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtPayload } from '../../auth/domain/auth-payload.interface';

@Resolver(() => ReturnObject)
@UseGuards(GqlAuthGuard, RolesGuard)
export class ReturnResolver {
  constructor(private readonly service: ReturnService) {}

  @Query(() => [ReturnObject], {
    description:
      "One page of returns, newest first: 20 by default, 100 at most. Returning total/totalPages as the paginated queries do would change this field's type, which GraphOS refuses; that comes with the next breaking pass.",
  })
  @Roles('OPERATOR')
  async returns(
    @Args('pagination', { type: () => PaginationInput, nullable: true })
    pagination?: PaginationInput,
  ): Promise<ReturnObject[]> {
    // Returns are history and this list only grows, so it cannot come back
    // whole. The argument alone is enough to bound it: omitted, the global
    // ValidationPipe hands the resolver a PaginationInput carrying the class
    // defaults, so the first page is what a client that asks for nothing gets.
    const result = await this.service.findAll(pagination);
    return result.items.map(toReturnObject);
  }

  @Query(() => ReturnObject)
  @Roles('OPERATOR')
  async bookReturn(
    @Args('id', { type: () => Int }) id: number,
  ): Promise<ReturnObject> {
    return toReturnObject(await this.service.findOne(id));
  }

  @Mutation(() => ReturnObject)
  @Roles('OPERATOR')
  async createReturn(
    @CurrentUser() currentUser: JwtPayload,
    @Args('input') input: CreateReturnInput,
  ): Promise<ReturnObject> {
    return toReturnObject(await this.service.create(input, currentUser.sub));
  }

  @Mutation(() => Boolean)
  @Roles('OPERATOR')
  removeReturn(@Args('id', { type: () => Int }) id: number): Promise<boolean> {
    return this.service.remove(id);
  }
}
