import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Body,
  Query,
  Request,
  UseGuards,
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { FileInterceptor } from '@nestjs/platform-express';
import { RolesGuard, Roles } from '../auth/roles.guard';
import { ArtworkService } from './artwork.service';
import { CreateArtworkDto } from './dto/create-artwork.dto';

@Controller('artworks')
@UseGuards(AuthGuard('jwt'))
export class ArtworkController {
  constructor(private artworkService: ArtworkService) {}

  @Post()
  @UseGuards(RolesGuard)
  @Roles('ARTIST', 'LEAD')
  @UseInterceptors(FileInterceptor('image', { storage: undefined }))
  async create(
    @Body() dto: CreateArtworkDto,
    @UploadedFile() file: Express.Multer.File,
    @Request() req,
  ) {
    return this.artworkService.create(dto, file, req.user.id);
  }

  @Get()
  async findAll(
    @Query('projectId') projectId?: string,
    @Query('categoryId') categoryId?: string,
    @Query('artistId') artistId?: string,
    @Query('status') status?: string,
  ) {
    return this.artworkService.findAll({
      projectId,
      categoryId,
      artistId,
      status,
    });
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.artworkService.findById(id);
  }

  @Delete(':id')
  async remove(@Param('id') id: string, @Request() req) {
    return this.artworkService.delete(id, req.user.id, req.user.role);
  }

  @Post(':id/comments')
  async addComment(
    @Param('id') id: string,
    @Body('content') content: string,
    @Request() req,
  ) {
    return this.artworkService.addComment(id, req.user.id, content);
  }

  @Get(':id/comments')
  async getComments(@Param('id') id: string) {
    return this.artworkService.getComments(id);
  }
}
