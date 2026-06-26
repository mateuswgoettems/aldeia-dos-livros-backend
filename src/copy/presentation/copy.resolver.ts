import { Args, Int, Mutation, Query, Resolver } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { CopyStatus } from '@prisma/client';
import { CopyService } from '../application/copy.service';
import { CopyObject } from './graphql/copy.type';
import { CreateCopyInput, UpdateCopyInput } from './graphql/copy.input';
import { GqlAuthGuard } from '../../common/guards/gql-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';

@Resolver(() => CopyObject)
@UseGuards(GqlAuthGuard, RolesGuard)
export class CopyResolver {
  constructor(private readonly service: CopyService) {}

  @Query(() => [CopyObject])
  copies(
    @Args('status', { type: () => CopyStatus, nullable: true })
    status?: CopyStatus,
  ): Promise<CopyObject[]> {
    return this.service.findAll(status);
  }

  @Query(() => CopyObject)
  copy(@Args('id', { type: () => Int }) id: number): Promise<CopyObject> {
    return this.service.findOne(id);
  }

  @Mutation(() => CopyObject)
  @Roles('OPERATOR')
  createCopy(@Args('input') input: CreateCopyInput): Promise<CopyObject> {
    return this.service.create(input);
  }

  @Mutation(() => CopyObject)
  @Roles('OPERATOR')
  updateCopy(
    @Args('id', { type: () => Int }) id: number,
    @Args('input') input: UpdateCopyInput,
  ): Promise<CopyObject> {
    return this.service.update(id, input);
  }

  @Mutation(() => Boolean)
  @Roles('OPERATOR')
  removeCopy(@Args('id', { type: () => Int }) id: number): Promise<boolean> {
    return this.service.remove(id);
  }
}
