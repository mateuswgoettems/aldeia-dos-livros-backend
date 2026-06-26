import {
  Args,
  Int,
  Mutation,
  Query,
  Resolver,
} from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { PublicationTypeService } from '../application/publication-type.service';
import { PublicationTypeObject } from './graphql/publication-type.type';
import {
  CreatePublicationTypeInput,
  UpdatePublicationTypeInput,
} from './graphql/publication-type.input';
import { GqlAuthGuard } from '../../common/guards/gql-auth.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';

@Resolver(() => PublicationTypeObject)
@UseGuards(GqlAuthGuard, RolesGuard)
export class PublicationTypeResolver {
  constructor(private readonly service: PublicationTypeService) {}

  @Query(() => [PublicationTypeObject])
  publicationTypes(): Promise<PublicationTypeObject[]> {
    return this.service.findAll();
  }

  @Query(() => PublicationTypeObject)
  publicationType(
    @Args('id', { type: () => Int }) id: number,
  ): Promise<PublicationTypeObject> {
    return this.service.findOne(id);
  }

  @Mutation(() => PublicationTypeObject)
  @Roles('OPERATOR')
  createPublicationType(
    @Args('input') input: CreatePublicationTypeInput,
  ): Promise<PublicationTypeObject> {
    return this.service.create(input);
  }

  @Mutation(() => PublicationTypeObject)
  @Roles('OPERATOR')
  updatePublicationType(
    @Args('id', { type: () => Int }) id: number,
    @Args('input') input: UpdatePublicationTypeInput,
  ): Promise<PublicationTypeObject> {
    return this.service.update(id, input);
  }

  @Mutation(() => Boolean)
  @Roles('OPERATOR')
  removePublicationType(
    @Args('id', { type: () => Int }) id: number,
  ): Promise<boolean> {
    return this.service.remove(id);
  }
}
