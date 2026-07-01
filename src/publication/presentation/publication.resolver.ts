import { Args, Int, Mutation, Query, Resolver } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { PublicationService } from '../application/publication.service';
import {
  PaginatedPublicationsObject,
  PublicationObject,
} from './graphql/publication.type';
import {
  CreatePublicationInput,
  PublicationFilterInput,
  UpdatePublicationInput,
} from './graphql/publication.input';
import { PaginationInput } from '../../common/pagination/pagination.input';
import { toPublicationObject } from './graphql/publication.mapper';
import { GqlAuthGuard } from '../../common/guards/gql-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';

@Resolver(() => PublicationObject)
export class PublicationResolver {
  constructor(private readonly service: PublicationService) {}

  @Query(() => PaginatedPublicationsObject)
  async publications(
    @Args('pagination', { type: () => PaginationInput, nullable: true })
    pagination?: PaginationInput,
    @Args('filter', { type: () => PublicationFilterInput, nullable: true })
    filter?: PublicationFilterInput,
  ): Promise<PaginatedPublicationsObject> {
    const result = await this.service.findAll(pagination, filter);
    return { ...result, items: result.items.map(toPublicationObject) };
  }

  @Query(() => PublicationObject)
  async publication(
    @Args('id', { type: () => Int }) id: number,
  ): Promise<PublicationObject> {
    return toPublicationObject(await this.service.findOne(id));
  }

  @Mutation(() => PublicationObject)
  @UseGuards(GqlAuthGuard, RolesGuard)
  @Roles('OPERATOR')
  async createPublication(
    @Args('input') input: CreatePublicationInput,
  ): Promise<PublicationObject> {
    return toPublicationObject(await this.service.create(input));
  }

  @Mutation(() => PublicationObject)
  @UseGuards(GqlAuthGuard, RolesGuard)
  @Roles('OPERATOR')
  async updatePublication(
    @Args('id', { type: () => Int }) id: number,
    @Args('input') input: UpdatePublicationInput,
  ): Promise<PublicationObject> {
    return toPublicationObject(await this.service.update(id, input));
  }

  @Mutation(() => Boolean)
  @UseGuards(GqlAuthGuard, RolesGuard)
  @Roles('OPERATOR')
  removePublication(
    @Args('id', { type: () => Int }) id: number,
  ): Promise<boolean> {
    return this.service.remove(id);
  }

  @Mutation(() => String)
  @UseGuards(GqlAuthGuard, RolesGuard)
  @Roles('OPERATOR')
  async generateCoverUploadUrl(
    @Args('publicationId', { type: () => Int }) publicationId: number,
    @Args('contentType') contentType: string,
  ): Promise<string> {
    return this.service.generateCoverUploadUrl(publicationId, contentType);
  }

  @Mutation(() => PublicationObject)
  @UseGuards(GqlAuthGuard, RolesGuard)
  @Roles('OPERATOR')
  async removePublicationCover(
    @Args('publicationId', { type: () => Int }) publicationId: number,
  ): Promise<PublicationObject> {
    return toPublicationObject(
      await this.service.removePublicationCover(publicationId),
    );
  }
}
