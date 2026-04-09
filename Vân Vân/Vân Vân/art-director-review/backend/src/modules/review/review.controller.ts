import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard, Roles } from '../auth/roles.guard';
import { ReviewService } from './review.service';

@Controller('reviews')
@UseGuards(AuthGuard('jwt'))
export class ReviewController {
  constructor(private reviewService: ReviewService) {}

  @Post('artwork/:artworkId')
  @UseGuards(RolesGuard)
  @Roles('LEAD', 'ARTIST')
  async reviewArtwork(@Param('artworkId') artworkId: string) {
    return this.reviewService.reviewArtwork(artworkId);
  }

  @Post('revision/:artworkId')
  @UseGuards(RolesGuard)
  @Roles('LEAD', 'ARTIST')
  async reviewRevision(
    @Param('artworkId') artworkId: string,
    @Body('originalArtworkId') originalArtworkId: string,
  ) {
    return this.reviewService.reviewRevision(artworkId, originalArtworkId);
  }

  @Get('artwork/:artworkId')
  async getReviewsByArtwork(@Param('artworkId') artworkId: string) {
    return this.reviewService.getReviewsByArtwork(artworkId);
  }

  @Get(':id')
  async getReview(@Param('id') id: string) {
    return this.reviewService.getReviewById(id);
  }
}
