import { IsString, IsOptional, MinLength } from 'class-validator';

export class CreateArtworkDto {
  @IsString()
  @MinLength(1)
  title: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsString()
  projectId: string;

  @IsString()
  @IsOptional()
  categoryId?: string;
}
