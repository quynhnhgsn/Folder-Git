import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import Anthropic from '@anthropic-ai/sdk';
import { PrismaService } from '../prisma/prisma.service';

interface ReviewCategory {
  score: number;
  notes: string;
}

interface ReviewResult {
  overallScore: number;
  verdict: 'APPROVED' | 'REVISION_NEEDED' | 'REJECTED';
  categories: {
    composition: ReviewCategory;
    color_and_lighting: ReviewCategory;
    style_consistency: ReviewCategory;
    technical_quality: ReviewCategory;
    game_readiness: ReviewCategory;
  };
  strengths: string[];
  issues: string[];
  suggestions: string[];
}

@Injectable()
export class ReviewService {
  private anthropic: Anthropic;

  constructor(private prisma: PrismaService) {
    this.anthropic = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY,
    });
  }

  async reviewArtwork(artworkId: string): Promise<any> {
    const artwork = await this.prisma.artwork.findUnique({
      where: { id: artworkId },
      include: {
        project: true,
        category: true,
        artist: {
          select: { id: true, name: true },
        },
      },
    });

    if (!artwork) {
      throw new NotFoundException('Artwork not found');
    }

    const styleGuideImages = await this.prisma.styleGuideImage.findMany({
      where: { projectId: artwork.projectId },
    });

    const reviewResult = await this.callClaudeForReview(
      artwork,
      styleGuideImages,
      null,
    );

    const review = await this.prisma.review.create({
      data: {
        artworkId,
        overallScore: reviewResult.overallScore,
        verdict: reviewResult.verdict,
        categories: reviewResult.categories as any,
        strengths: reviewResult.strengths,
        issues: reviewResult.issues,
        suggestions: reviewResult.suggestions,
      },
    });

    await this.prisma.artwork.update({
      where: { id: artworkId },
      data: {
        status: reviewResult.verdict === 'APPROVED'
          ? 'APPROVED'
          : reviewResult.verdict === 'REJECTED'
            ? 'REJECTED'
            : 'REVISION_NEEDED',
      },
    });

    return {
      review,
      artwork: await this.prisma.artwork.findUnique({
        where: { id: artworkId },
        include: {
          artist: { select: { id: true, name: true, email: true } },
          project: { select: { id: true, name: true } },
          category: true,
          reviews: { orderBy: { createdAt: 'desc' } },
        },
      }),
    };
  }

  async reviewRevision(
    artworkId: string,
    originalArtworkId: string,
  ): Promise<any> {
    const artwork = await this.prisma.artwork.findUnique({
      where: { id: artworkId },
      include: {
        project: true,
        category: true,
        artist: { select: { id: true, name: true } },
      },
    });

    if (!artwork) {
      throw new NotFoundException('Artwork not found');
    }

    const originalArtwork = await this.prisma.artwork.findUnique({
      where: { id: originalArtworkId },
      include: {
        reviews: { orderBy: { createdAt: 'desc' }, take: 1 },
      },
    });

    if (!originalArtwork) {
      throw new NotFoundException('Original artwork not found');
    }

    const styleGuideImages = await this.prisma.styleGuideImage.findMany({
      where: { projectId: artwork.projectId },
    });

    const reviewResult = await this.callClaudeForReview(
      artwork,
      styleGuideImages,
      originalArtwork,
    );

    const review = await this.prisma.review.create({
      data: {
        artworkId,
        overallScore: reviewResult.overallScore,
        verdict: reviewResult.verdict,
        categories: reviewResult.categories as any,
        strengths: reviewResult.strengths,
        issues: reviewResult.issues,
        suggestions: reviewResult.suggestions,
      },
    });

    await this.prisma.artwork.update({
      where: { id: artworkId },
      data: {
        status: reviewResult.verdict === 'APPROVED'
          ? 'APPROVED'
          : reviewResult.verdict === 'REJECTED'
            ? 'REJECTED'
            : 'REVISION_NEEDED',
      },
    });

    return {
      review,
      artwork: await this.prisma.artwork.findUnique({
        where: { id: artworkId },
        include: {
          artist: { select: { id: true, name: true, email: true } },
          project: { select: { id: true, name: true } },
          category: true,
          reviews: { orderBy: { createdAt: 'desc' } },
        },
      }),
    };
  }

  async getReviewsByArtwork(artworkId: string) {
    const artwork = await this.prisma.artwork.findUnique({
      where: { id: artworkId },
    });

    if (!artwork) {
      throw new NotFoundException('Artwork not found');
    }

    return this.prisma.review.findMany({
      where: { artworkId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getReviewById(id: string) {
    const review = await this.prisma.review.findUnique({
      where: { id },
      include: {
        artwork: {
          include: {
            artist: { select: { id: true, name: true } },
            project: { select: { id: true, name: true } },
            category: true,
          },
        },
      },
    });

    if (!review) {
      throw new NotFoundException('Review not found');
    }

    return review;
  }

  private async callClaudeForReview(
    artwork: any,
    styleGuideImages: any[],
    originalArtwork: any | null,
  ): Promise<ReviewResult> {
    const systemPrompt = `You are an expert AI Art Director for game development projects. Your role is to provide thorough, professional art reviews that help game artists improve their work and ensure visual consistency across the project.

You evaluate artwork based on five key categories, each scored from 1 to 10:
1. **Composition** - Layout, visual hierarchy, focal points, balance, and use of space
2. **Color & Lighting** - Color palette harmony, lighting consistency, mood, contrast, and readability
3. **Style Consistency** - How well the artwork matches the project's established style guide and visual identity
4. **Technical Quality** - Clean linework, proper resolution, artifact-free rendering, texture quality, and polish
5. **Game Readiness** - Suitability for in-game use, proper asset formatting, silhouette readability, and scalability

Scoring Guidelines:
- 9-10: Exceptional, ship-ready quality
- 7-8: Good quality with minor improvements possible
- 5-6: Acceptable but needs refinement
- 3-4: Below standard, significant revisions required
- 1-2: Does not meet minimum quality standards

Verdict Rules:
- APPROVED: Overall score >= 7 AND no individual category below 5
- REVISION_NEEDED: Overall score >= 5 but has categories below 5, OR overall score between 5-6.99
- REJECTED: Overall score < 5

You MUST respond with valid JSON only, no additional text. Use this exact structure:
{
  "overallScore": <number>,
  "verdict": "<APPROVED|REVISION_NEEDED|REJECTED>",
  "categories": {
    "composition": { "score": <number>, "notes": "<detailed feedback>" },
    "color_and_lighting": { "score": <number>, "notes": "<detailed feedback>" },
    "style_consistency": { "score": <number>, "notes": "<detailed feedback>" },
    "technical_quality": { "score": <number>, "notes": "<detailed feedback>" },
    "game_readiness": { "score": <number>, "notes": "<detailed feedback>" }
  },
  "strengths": ["<specific strength 1>", "<specific strength 2>", ...],
  "issues": ["<specific issue 1>", "<specific issue 2>", ...],
  "suggestions": ["<actionable suggestion 1>", "<actionable suggestion 2>", ...]
}

Be specific and actionable in your feedback. Reference particular areas of the artwork. Mention how issues relate to game art production standards.`;

    const contentBlocks: any[] = [];

    if (styleGuideImages.length > 0) {
      contentBlocks.push({
        type: 'text',
        text: `The following are style guide reference images for project "${artwork.project.name}". Use these to evaluate style consistency:`,
      });

      for (const guide of styleGuideImages) {
        contentBlocks.push({
          type: 'image',
          source: {
            type: 'url',
            url: guide.imageUrl,
          },
        });
        contentBlocks.push({
          type: 'text',
          text: `Style guide reference - Category: "${guide.category}"${guide.description ? `, Description: "${guide.description}"` : ''}`,
        });
      }
    }

    if (originalArtwork) {
      contentBlocks.push({
        type: 'text',
        text: 'The following is the ORIGINAL artwork that was previously reviewed and needed revision:',
      });
      contentBlocks.push({
        type: 'image',
        source: {
          type: 'url',
          url: originalArtwork.imageUrl,
        },
      });

      if (originalArtwork.reviews && originalArtwork.reviews.length > 0) {
        const previousReview = originalArtwork.reviews[0];
        contentBlocks.push({
          type: 'text',
          text: `Previous review feedback - Score: ${previousReview.overallScore}, Verdict: ${previousReview.verdict}. Issues found: ${JSON.stringify(previousReview.issues)}. Suggestions given: ${JSON.stringify(previousReview.suggestions)}`,
        });
      }

      contentBlocks.push({
        type: 'text',
        text: 'Now review the REVISED version below. Compare it against the original and note improvements as well as remaining issues:',
      });
    }

    contentBlocks.push({
      type: 'text',
      text: `Artwork to review:
- Title: "${artwork.title}"
- Project: "${artwork.project.name}"
- Artist: "${artwork.artist.name}"
${artwork.category ? `- Category: "${artwork.category.name}"` : ''}
${artwork.description ? `- Description: "${artwork.description}"` : ''}

Please analyze this artwork image:`,
    });

    contentBlocks.push({
      type: 'image',
      source: {
        type: 'url',
        url: artwork.imageUrl,
      },
    });

    contentBlocks.push({
      type: 'text',
      text: 'Provide your detailed review as a JSON object following the exact structure specified in your instructions.',
    });

    const response = await this.anthropic.messages.create({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 4096,
      system: systemPrompt,
      messages: [
        {
          role: 'user',
          content: contentBlocks,
        },
      ],
    });

    const textBlock = response.content.find((block) => block.type === 'text');
    if (!textBlock || textBlock.type !== 'text') {
      throw new BadRequestException('Failed to get review from AI');
    }

    let reviewText = textBlock.text.trim();

    const jsonMatch = reviewText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new BadRequestException('AI response did not contain valid JSON');
    }

    let reviewResult: ReviewResult;
    try {
      reviewResult = JSON.parse(jsonMatch[0]);
    } catch (error) {
      throw new BadRequestException('Failed to parse AI review response');
    }

    if (
      !reviewResult.overallScore ||
      !reviewResult.verdict ||
      !reviewResult.categories
    ) {
      throw new BadRequestException('AI review response is missing required fields');
    }

    return reviewResult;
  }
}
