import { Args, Int, Mutation, Query, Resolver } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { CopyStatus } from '@prisma/client';
import { CopyService } from '../application/copy.service';
import { CopyObject } from './graphql/copy.type';
import { CreateCopyInput, UpdateCopyInput } from './graphql/copy.input';
import { toCopyObject } from './graphql/copy.mapper';
import { GqlAuthGuard } from '../../common/guards/gql-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';

@Resolver(() => CopyObject)
@UseGuards(GqlAuthGuard, RolesGuard)
export class CopyResolver {
  constructor(private readonly service: CopyService) {}

  @Query(() => [CopyObject])
  async copies(
    @Args('status', { type: () => CopyStatus, nullable: true })
    status?: CopyStatus,
    @Args('publicationId', { type: () => Int, nullable: true })
    publicationId?: number,
  ): Promise<CopyObject[]> {
    const copies = await this.service.findAll(status, publicationId);
    return copies.map(toCopyObject);
  }

  @Query(() => CopyObject)
  async copy(@Args('id', { type: () => Int }) id: number): Promise<CopyObject> {
    return toCopyObject(await this.service.findOne(id));
  }

  @Mutation(() => CopyObject)
  @Roles('OPERATOR')
  async createCopy(@Args('input') input: CreateCopyInput): Promise<CopyObject> {
    return toCopyObject(await this.service.create(input));
  }

  @Mutation(() => CopyObject)
  @Roles('OPERATOR')
  async updateCopy(
    @Args('id', { type: () => Int }) id: number,
    @Args('input') input: UpdateCopyInput,
  ): Promise<CopyObject> {
    return toCopyObject(await this.service.update(id, input));
  }

  @Mutation(() => Boolean)
  @Roles('OPERATOR')
  removeCopy(@Args('id', { type: () => Int }) id: number): Promise<boolean> {
    return this.service.remove(id);
  }
}
