import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UploadService } from '../upload/upload.service';
import { CreateStyleGuideDto } from './dto/create-style-guide.dto';

@Injectable()
export class StyleGuideService {
  constructor(
    private prisma: PrismaService,
    private uploadService: UploadService,
  ) {}

  async uploadStyleGuideImage(
    projectId: string,
    file: Express.Multer.File,
    dto: CreateStyleGuideDto,
  ) {
    const project = await this.prisma.project.findUnique({
      where: { id: projectId },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    const { imageUrl, publicId } = await this.uploadService.uploadImage(
      file,
      `art-director/style-guides/${projectId}`,
    );

    return this.prisma.styleGuideImage.create({
      data: {
        projectId,
        category: dto.category,
        imageUrl,
        publicId,
        description: dto.description,
      },
    });
  }

  async findByProject(projectId: string) {
    return this.prisma.styleGuideImage.findMany({
      where: { projectId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findByProjectAndCategory(projectId: string, category: string) {
    return this.prisma.styleGuideImage.findMany({
      where: { projectId, category },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findById(id: string) {
    const image = await this.prisma.styleGuideImage.findUnique({
      where: { id },
    });

    if (!image) {
      throw new NotFoundException('Style guide image not found');
    }

    return image;
  }

  async deleteStyleGuideImage(id: string) {
    const image = await this.findById(id);

    await this.uploadService.deleteImage(image.publicId);
    await this.prisma.styleGuideImage.delete({ where: { id } });

    return { message: 'Style guide image deleted successfully' };
  }
}
