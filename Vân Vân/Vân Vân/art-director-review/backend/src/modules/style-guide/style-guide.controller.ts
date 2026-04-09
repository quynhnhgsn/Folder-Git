import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { FileInterceptor } from '@nestjs/platform-express';
import { RolesGuard, Roles } from '../auth/roles.guard';
import { StyleGuideService } from './style-guide.service';
import { CreateStyleGuideDto } from './dto/create-style-guide.dto';

@Controller('style-guides')
@UseGuards(AuthGuard('jwt'))
export class StyleGuideController {
  constructor(private styleGuideService: StyleGuideService) {}

  @Post(':projectId')
  @UseGuards(RolesGuard)
  @Roles('LEAD')
  @UseInterceptors(FileInterceptor('image', { storage: undefined }))
  async upload(
    @Param('projectId') projectId: string,
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: CreateStyleGuideDto,
  ) {
    return this.styleGuideService.uploadStyleGuideImage(projectId, file, dto);
  }

  @Get('project/:projectId')
  async findByProject(
    @Param('projectId') projectId: string,
    @Query('category') category?: string,
  ) {
    if (category) {
      return this.styleGuideService.findByProjectAndCategory(projectId, category);
    }
    return this.styleGuideService.findByProject(projectId);
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.styleGuideService.findById(id);
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles('LEAD')
  async remove(@Param('id') id: string) {
    return this.styleGuideService.deleteStyleGuideImage(id);
  }
}
