import { Field, InputType, Int, PartialType } from '@nestjs/graphql';
import {
  ArrayMinSize,
  ArrayNotEmpty,
  IsInt,
  IsISBN,
  IsNotEmpty,
  IsOptional,
  IsPositive,
  MaxLength,
} from 'class-validator';
import { AuthorRole } from '@prisma/client';

@InputType()
export class PublicationFilterInput {
  @Field({ nullable: true })
  @IsOptional()
  @MaxLength(100)
  title?: string;

  @Field({ nullable: true })
  @IsOptional()
  isbn?: string;

  @Field(() => Int, { nullable: true })
  @IsOptional()
  @IsInt()
  publicationTypeId?: number;

  @Field({
    nullable: true,
    description:
      'When true, only return publications that have at least one available (non-deleted, AVAILABLE) copy.',
  })
  @IsOptional()
  onlyWithAvailableCopy?: boolean;
}

@InputType()
export class AuthorPublicationInput {
  @Field(() => Int)
  authorId: number;

  @Field(() => AuthorRole, { nullable: true })
  role?: AuthorRole;
}

@InputType()
export class CreatePublicationInput {
  @Field()
  @IsNotEmpty()
  @MaxLength(100)
  title: string;

  @Field(() => Int)
  @IsInt()
  @IsPositive()
  publicationYear: number;

  @Field({ nullable: true })
  @IsOptional()
  @IsISBN()
  isbn?: string;

  @Field({ nullable: true })
  @IsOptional()
  @MaxLength(50)
  publisher?: string;

  @Field({ nullable: true })
  @IsOptional()
  @MaxLength(10)
  edition?: string;

  @Field(() => Int)
  @IsInt()
  publicationTypeId: number;

  @Field(() => [AuthorPublicationInput], { nullable: true })
  @ArrayNotEmpty({ message: 'At least one author is required' })
  @ArrayMinSize(1)
  authors?: AuthorPublicationInput[];
}

@InputType()
export class UpdatePublicationInput extends PartialType(
  CreatePublicationInput,
) {}
