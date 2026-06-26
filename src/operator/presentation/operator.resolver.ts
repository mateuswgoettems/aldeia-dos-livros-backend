import { Args, Int, Mutation, Query, Resolver } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { OperatorService } from '../application/operator.service';
import { OperatorObject } from './graphql/operator.type';
import {
  CreateOperatorInput,
  UpdateOperatorInput,
} from './graphql/operator.input';
import { toOperatorObject } from './graphql/operator.mapper';
import { GqlAuthGuard } from '../../common/guards/gql-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';

@Resolver(() => OperatorObject)
@UseGuards(GqlAuthGuard, RolesGuard)
export class OperatorResolver {
  constructor(private readonly service: OperatorService) {}

  @Query(() => [OperatorObject])
  @Roles('OPERATOR')
  async operators(): Promise<OperatorObject[]> {
    const operators = await this.service.findAll();
    return operators.map(toOperatorObject);
  }

  @Query(() => OperatorObject)
  @Roles('OPERATOR')
  async operator(
    @Args('id', { type: () => Int }) id: number,
  ): Promise<OperatorObject> {
    return toOperatorObject(await this.service.findOne(id));
  }

  @Mutation(() => OperatorObject)
  @Roles('OPERATOR')
  async createOperator(
    @Args('input') input: CreateOperatorInput,
  ): Promise<OperatorObject> {
    return toOperatorObject(await this.service.create(input));
  }

  @Mutation(() => OperatorObject)
  @Roles('OPERATOR')
  async updateOperator(
    @Args('id', { type: () => Int }) id: number,
    @Args('input') input: UpdateOperatorInput,
  ): Promise<OperatorObject> {
    return toOperatorObject(await this.service.update(id, input));
  }

  @Mutation(() => Boolean)
  @Roles('OPERATOR')
  removeOperator(
    @Args('id', { type: () => Int }) id: number,
  ): Promise<boolean> {
    return this.service.remove(id);
  }
}
