import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateProjectDto,
  UpdateProjectDto,
  CreateAssetCategoryDto,
} from './dto/create-project.dto';

@Injectable()
export class ProjectService {
  constructor(private prisma: PrismaService) {}

  async createProject(dto: CreateProjectDto) {
    return this.prisma.project.create({
      data: {
        name: dto.name,
        description: dto.description,
      },
      include: {
        assetCategories: true,
        styleGuideImages: true,
      },
    });
  }

  async findAllProjects() {
    return this.prisma.project.findMany({
      include: {
        assetCategories: true,
        styleGuideImages: true,
        _count: {
          select: { artworks: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findProjectById(id: string) {
    const project = await this.prisma.project.findUnique({
      where: { id },
      include: {
        assetCategories: true,
        styleGuideImages: true,
        _count: {
          select: { artworks: true },
        },
      },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    return project;
  }

  async updateProject(id: string, dto: UpdateProjectDto) {
    await this.findProjectById(id);

    return this.prisma.project.update({
      where: { id },
      data: {
        ...(dto.name && { name: dto.name }),
        ...(dto.description !== undefined && { description: dto.description }),
      },
      include: {
        assetCategories: true,
        styleGuideImages: true,
      },
    });
  }

  async deleteProject(id: string) {
    await this.findProjectById(id);
    await this.prisma.project.delete({ where: { id } });
    return { message: 'Project deleted successfully' };
  }

  async createAssetCategory(projectId: string, dto: CreateAssetCategoryDto) {
    await this.findProjectById(projectId);

    return this.prisma.assetCategory.create({
      data: {
        projectId,
        name: dto.name,
        description: dto.description,
      },
    });
  }

  async findAssetCategories(projectId: string) {
    await this.findProjectById(projectId);

    return this.prisma.assetCategory.findMany({
      where: { projectId },
      include: {
        _count: {
          select: { artworks: true },
        },
      },
    });
  }

  async deleteAssetCategory(categoryId: string) {
    const category = await this.prisma.assetCategory.findUnique({
      where: { id: categoryId },
    });

    if (!category) {
      throw new NotFoundException('Asset category not found');
    }

    await this.prisma.assetCategory.delete({ where: { id: categoryId } });
    return { message: 'Asset category deleted successfully' };
  }
}
