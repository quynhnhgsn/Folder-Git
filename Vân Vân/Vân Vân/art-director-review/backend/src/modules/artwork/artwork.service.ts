import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UploadService } from '../upload/upload.service';
import { CreateArtworkDto } from './dto/create-artwork.dto';

@Injectable()
export class ArtworkService {
  constructor(
    private prisma: PrismaService,
    private uploadService: UploadService,
  ) {}

  async create(
    dto: CreateArtworkDto,
    file: Express.Multer.File,
    artistId: string,
  ) {
    const project = await this.prisma.project.findUnique({
      where: { id: dto.projectId },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    if (dto.categoryId) {
      const category = await this.prisma.assetCategory.findUnique({
        where: { id: dto.categoryId },
      });
      if (!category) {
        throw new NotFoundException('Asset category not found');
      }
    }

    const { imageUrl, publicId } = await this.uploadService.uploadImage(
      file,
      `art-director/artworks/${dto.projectId}`,
    );

    return this.prisma.artwork.create({
      data: {
        title: dto.title,
        description: dto.description,
        artistId,
        projectId: dto.projectId,
        categoryId: dto.categoryId,
        imageUrl,
        publicId,
      },
      include: {
        artist: {
          select: { id: true, name: true, email: true, avatar: true },
        },
        project: { select: { id: true, name: true } },
        category: true,
        reviews: true,
      },
    });
  }

  async findAll(filters?: {
    projectId?: string;
    categoryId?: string;
    artistId?: string;
    status?: string;
  }) {
    const where: any = {};

    if (filters?.projectId) where.projectId = filters.projectId;
    if (filters?.categoryId) where.categoryId = filters.categoryId;
    if (filters?.artistId) where.artistId = filters.artistId;
    if (filters?.status) where.status = filters.status;

    return this.prisma.artwork.findMany({
      where,
      include: {
        artist: {
          select: { id: true, name: true, email: true, avatar: true },
        },
        project: { select: { id: true, name: true } },
        category: true,
        reviews: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
        _count: {
          select: { comments: true, reviews: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findById(id: string) {
    const artwork = await this.prisma.artwork.findUnique({
      where: { id },
      include: {
        artist: {
          select: { id: true, name: true, email: true, avatar: true },
        },
        project: { select: { id: true, name: true } },
        category: true,
        reviews: {
          orderBy: { createdAt: 'desc' },
        },
        comments: {
          include: {
            user: {
              select: { id: true, name: true, avatar: true },
            },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!artwork) {
      throw new NotFoundException('Artwork not found');
    }

    return artwork;
  }

  async delete(id: string, userId: string, userRole: string) {
    const artwork = await this.findById(id);

    if (artwork.artistId !== userId && userRole !== 'LEAD') {
      throw new ForbiddenException('You can only delete your own artworks');
    }

    await this.uploadService.deleteImage(artwork.publicId);
    await this.prisma.artwork.delete({ where: { id } });

    return { message: 'Artwork deleted successfully' };
  }

  async addComment(artworkId: string, userId: string, content: string) {
    await this.findById(artworkId);

    return this.prisma.comment.create({
      data: {
        artworkId,
        userId,
        content,
      },
      include: {
        user: {
          select: { id: true, name: true, avatar: true },
        },
      },
    });
  }

  async getComments(artworkId: string) {
    await this.findById(artworkId);

    return this.prisma.comment.findMany({
      where: { artworkId },
      include: {
        user: {
          select: { id: true, name: true, avatar: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async updateStatus(id: string, status: string) {
    await this.findById(id);

    return this.prisma.artwork.update({
      where: { id },
      data: { status: status as any },
    });
  }
}
