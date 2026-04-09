import { Module } from '@nestjs/common';
import { StyleGuideController } from './style-guide.controller';
import { StyleGuideService } from './style-guide.service';
import { UploadModule } from '../upload/upload.module';

@Module({
  imports: [UploadModule],
  controllers: [StyleGuideController],
  providers: [StyleGuideService],
  exports: [StyleGuideService],
})
export class StyleGuideModule {}
