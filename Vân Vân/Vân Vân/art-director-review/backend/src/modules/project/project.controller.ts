import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard, Roles } from '../auth/roles.guard';
import { ProjectService } from './project.service';
import {
  CreateProjectDto,
  UpdateProjectDto,
  CreateAssetCategoryDto,
} from './dto/create-project.dto';

@Controller('projects')
@UseGuards(AuthGuard('jwt'))
export class ProjectController {
  constructor(private projectService: ProjectService) {}

  @Post()
  @UseGuards(RolesGuard)
  @Roles('LEAD')
  async createProject(@Body() dto: CreateProjectDto) {
    return this.projectService.createProject(dto);
  }

  @Get()
  async findAll() {
    return this.projectService.findAllProjects();
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.projectService.findProjectById(id);
  }

  @Put(':id')
  @UseGuards(RolesGuard)
  @Roles('LEAD')
  async update(@Param('id') id: string, @Body() dto: UpdateProjectDto) {
    return this.projectService.updateProject(id, dto);
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles('LEAD')
  async remove(@Param('id') id: string) {
    return this.projectService.deleteProject(id);
  }

  @Post(':projectId/categories')
  @UseGuards(RolesGuard)
  @Roles('LEAD')
  async createCategory(
    @Param('projectId') projectId: string,
    @Body() dto: CreateAssetCategoryDto,
  ) {
    return this.projectService.createAssetCategory(projectId, dto);
  }

  @Get(':projectId/categories')
  async findCategories(@Param('projectId') projectId: string) {
    return this.projectService.findAssetCategories(projectId);
  }

  @Delete('categories/:categoryId')
  @UseGuards(RolesGuard)
  @Roles('LEAD')
  async removeCategory(@Param('categoryId') categoryId: string) {
    return this.projectService.deleteAssetCategory(categoryId);
  }
}
