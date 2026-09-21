import { Args, Int, Mutation, Query, Resolver } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { ReturnService } from '../application/return.service';
import { ReturnObject } from './graphql/return.type';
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

  @Query(() => [ReturnObject])
  @Roles('OPERATOR')
  async returns(): Promise<ReturnObject[]> {
    const returns = await this.service.findAll();
    return returns.map(toReturnObject);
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
