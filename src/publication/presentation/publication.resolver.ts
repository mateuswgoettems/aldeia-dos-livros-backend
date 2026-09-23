import { Args, Int, Mutation, Query, Resolver } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { PublicationService } from '../application/publication.service';
import {
  CoverUploadObject,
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

  @Mutation(() => CoverUploadObject, {
    description:
      'Step one of setting a cover: PUT the file to uploadUrl, then call setPublicationCover with the key.',
  })
  @UseGuards(GqlAuthGuard, RolesGuard)
  @Roles('OPERATOR')
  async prepareCoverUpload(
    @Args('publicationId', { type: () => Int }) publicationId: number,
    @Args('contentType') contentType: string,
  ): Promise<CoverUploadObject> {
    return this.service.prepareCoverUpload(publicationId, contentType);
  }

  @Mutation(() => PublicationObject, {
    description:
      'Step two: records the uploaded file as the cover. The address stored is built by the server from the key.',
  })
  @UseGuards(GqlAuthGuard, RolesGuard)
  @Roles('OPERATOR')
  async setPublicationCover(
    @Args('publicationId', { type: () => Int }) publicationId: number,
    @Args('key') key: string,
  ): Promise<PublicationObject> {
    return toPublicationObject(
      await this.service.setPublicationCover(publicationId, key),
    );
  }

  @Mutation(() => String, {
    deprecationReason:
      'Use prepareCoverUpload: it also returns the key and public URL, and it no longer deletes the current cover before the new one exists.',
  })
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
