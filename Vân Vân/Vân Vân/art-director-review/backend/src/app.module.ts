import { Module } from '@nestjs/common';
import { PrismaModule } from './modules/prisma/prisma.module';
import { AuthModule } from './modules/auth/auth.module';
import { ArtworkModule } from './modules/artwork/artwork.module';
import { ReviewModule } from './modules/review/review.module';
import { StyleGuideModule } from './modules/style-guide/style-guide.module';
import { UploadModule } from './modules/upload/upload.module';
import { ProjectModule } from './modules/project/project.module';

@Module({
  imports: [
    PrismaModule,
    AuthModule,
    ArtworkModule,
    ReviewModule,
    StyleGuideModule,
    UploadModule,
    ProjectModule,
  ],
})
export class AppModule {}
