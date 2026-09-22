import { Args, Int, Mutation, Query, Resolver } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { PublicationTypeService } from '../application/publication-type.service';
import { PublicationTypeObject } from './graphql/publication-type.type';
import {
  CreatePublicationTypeInput,
  UpdatePublicationTypeInput,
} from './graphql/publication-type.input';
import { toPublicationTypeObject } from './graphql/publication-type.mapper';
import { GqlAuthGuard } from '../../common/guards/gql-auth.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';

@Resolver(() => PublicationTypeObject)
@UseGuards(GqlAuthGuard, RolesGuard)
export class PublicationTypeResolver {
  constructor(private readonly service: PublicationTypeService) {}

  @Query(() => [PublicationTypeObject], {
    description:
      'Every publication type, unpaginated on purpose: this is a reference table an operator curates by hand — eight rows in the seed — and the forms need all of them to fill a select.',
  })
  async publicationTypes(): Promise<PublicationTypeObject[]> {
    const types = await this.service.findAll();
    return types.map(toPublicationTypeObject);
  }

  @Query(() => PublicationTypeObject)
  async publicationType(
    @Args('id', { type: () => Int }) id: number,
  ): Promise<PublicationTypeObject> {
    return toPublicationTypeObject(await this.service.findOne(id));
  }

  @Mutation(() => PublicationTypeObject)
  @Roles('OPERATOR')
  async createPublicationType(
    @Args('input') input: CreatePublicationTypeInput,
  ): Promise<PublicationTypeObject> {
    return toPublicationTypeObject(await this.service.create(input));
  }

  @Mutation(() => PublicationTypeObject)
  @Roles('OPERATOR')
  async updatePublicationType(
    @Args('id', { type: () => Int }) id: number,
    @Args('input') input: UpdatePublicationTypeInput,
  ): Promise<PublicationTypeObject> {
    return toPublicationTypeObject(await this.service.update(id, input));
  }

  @Mutation(() => Boolean)
  @Roles('OPERATOR')
  removePublicationType(
    @Args('id', { type: () => Int }) id: number,
  ): Promise<boolean> {
    return this.service.remove(id);
  }
}
