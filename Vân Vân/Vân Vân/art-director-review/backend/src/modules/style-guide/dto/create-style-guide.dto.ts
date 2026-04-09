import { IsString, IsOptional, MinLength } from 'class-validator';

export class CreateStyleGuideDto {
  @IsString()
  @MinLength(1)
  category: string;

  @IsString()
  @IsOptional()
  description?: string;
}
