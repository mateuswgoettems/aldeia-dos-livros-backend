import { Args, Int, Mutation, Query, Resolver } from '@nestjs/graphql';
import { BadRequestException, UseGuards } from '@nestjs/common';
import { CopyService } from '../application/copy.service';
import { CopyObject } from './graphql/copy.type';
import {
  CreateCopyInput,
  UpdateCopyInput,
  CopyFilterInput,
} from './graphql/copy.input';
import { toCopyObject } from './graphql/copy.mapper';
import { GqlAuthGuard } from '../../common/guards/gql-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';

@Resolver(() => CopyObject)
export class CopyResolver {
  constructor(private readonly service: CopyService) {}

  @Query(() => [CopyObject], {
    description:
      'Copies of one publication. filter.publicationId is required — it is optional in the schema only until the deprecated shapes are dropped.',
  })
  async copies(
    @Args('filter', { type: () => CopyFilterInput, nullable: true })
    filter?: CopyFilterInput,
  ): Promise<CopyObject[]> {
    // Enforced here rather than in the schema: making the field non-null is a
    // breaking change, and GraphOS still sees calls without it from clients
    // deployed before this. It becomes Int! in the same pass that drops the
    // deprecated operatorId fields.
    if (filter?.publicationId === undefined) {
      throw new BadRequestException(
        'copies requires filter.publicationId; browse the catalog through publications instead',
      );
    }

    const copies = await this.service.findAll(
      filter.publicationId,
      filter.status,
    );
    return copies.map(toCopyObject);
  }

  @Query(() => CopyObject)
  async copy(@Args('id', { type: () => Int }) id: number): Promise<CopyObject> {
    return toCopyObject(await this.service.findOne(id));
  }

  @Mutation(() => CopyObject)
  @UseGuards(GqlAuthGuard, RolesGuard)
  @Roles('OPERATOR')
  async createCopy(@Args('input') input: CreateCopyInput): Promise<CopyObject> {
    return toCopyObject(await this.service.create(input));
  }

  @Mutation(() => CopyObject)
  @UseGuards(GqlAuthGuard, RolesGuard)
  @Roles('OPERATOR')
  async updateCopy(
    @Args('id', { type: () => Int }) id: number,
    @Args('input') input: UpdateCopyInput,
  ): Promise<CopyObject> {
    return toCopyObject(await this.service.update(id, input));
  }

  @Mutation(() => Boolean)
  @UseGuards(GqlAuthGuard, RolesGuard)
  @Roles('OPERATOR')
  removeCopy(@Args('id', { type: () => Int }) id: number): Promise<boolean> {
    return this.service.remove(id);
  }
}
