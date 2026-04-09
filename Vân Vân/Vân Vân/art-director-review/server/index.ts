import "dotenv/config";
import express, { Request, Response } from "express";
import cors from "cors";
import Anthropic from "@anthropic-ai/sdk";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface ArtDirectionGuidelines {
  proportions: string;
  lineStyle: string;
  rendering: string;
  colorRules: string[];
  compositionRules: string[];
  doNots: string[];
}

interface ProjectContext {
  name: string;
  styleName: string;
  styleDescription: string;
  colorPalette: string[];
  moodTags: string[];
  artDirectionGuidelines: ArtDirectionGuidelines;
  customNotes: string;
  category: string;
}

interface ReviewRequestBody {
  artworkImage: string; // base64 data URL
  projectContext: ProjectContext;
  referenceImages?: string[]; // base64 data URLs
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const SYSTEM_PROMPT = `You are a Senior Art Director at a game studio. You review artwork submissions against the project's established style guide and art direction guidelines.

Your review must be:
- Specific and actionable (not vague)
- Reference the exact guidelines that were met or violated
- Constructive — help the artist improve
- Honest — don't sugarcoat real issues

You MUST respond in valid JSON format only, no markdown.`;

function buildUserPrompt(ctx: ProjectContext): string {
  const g = ctx.artDirectionGuidelines;

  return `PROJECT: ${ctx.name}
STYLE: ${ctx.styleName}
STYLE DESCRIPTION: ${ctx.styleDescription}

COLOR PALETTE: ${ctx.colorPalette.join(", ")}

MOOD TAGS: ${ctx.moodTags.join(", ")}

ART DIRECTION GUIDELINES:
- Proportions: ${g.proportions}
- Line Style: ${g.lineStyle}
- Rendering: ${g.rendering}
- Color Rules:
${g.colorRules.map((r) => `  * ${r}`).join("\n")}
- Composition Rules:
${g.compositionRules.map((r) => `  * ${r}`).join("\n")}
- Do Nots:
${g.doNots.map((r) => `  * ${r}`).join("\n")}

CUSTOM NOTES: ${ctx.customNotes}

ASSET CATEGORY: ${ctx.category}

Compare the FIRST image (the artwork) against the reference images (style guide). Evaluate how well the artwork follows the project's art direction guidelines.

Respond with ONLY valid JSON in this exact format:
{
  "overallScore": <number 0-10>,
  "verdict": "<APPROVED | REVISION_NEEDED | REJECTED>",
  "scores": {
    "composition": <number 0-10>,
    "colorLighting": <number 0-10>,
    "styleConsistency": <number 0-10>,
    "technicalQuality": <number 0-10>,
    "gameReadiness": <number 0-10>
  },
  "issues": [
    {
      "title": "<short issue title>",
      "description": "<detailed explanation>",
      "severity": "<critical | warning | info>",
      "category": "<composition | colorLighting | styleConsistency | technicalQuality | gameReadiness>",
      "suggestion": "<how to fix>"
    }
  ],
  "strengths": [
    {
      "title": "<short strength title>",
      "description": "<why this is good>",
      "category": "<composition | colorLighting | styleConsistency | technicalQuality | gameReadiness>"
    }
  ],
  "summary": "<2-3 sentence overall summary>"
}

Rules for verdict:
- "APPROVED" if overallScore >= 7.0
- "REVISION_NEEDED" if overallScore >= 4.0
- "REJECTED" if overallScore < 4.0`;
}

/**
 * Extract the media type and raw base64 data from a data URL.
 * Supports formats like "data:image/png;base64,iVBOR..."
 */
function parseDataUrl(dataUrl: string): {
  mediaType: "image/png" | "image/jpeg" | "image/gif" | "image/webp";
  data: string;
} {
  const match = dataUrl.match(
    /^data:(image\/(?:png|jpeg|gif|webp));base64,(.+)$/
  );
  if (!match) {
    // Fallback: treat as png if we can't parse
    return {
      mediaType: "image/png",
      data: dataUrl.replace(/^data:.*?;base64,/, ""),
    };
  }
  return {
    mediaType: match[1] as
      | "image/png"
      | "image/jpeg"
      | "image/gif"
      | "image/webp",
    data: match[2],
  };
}

// ---------------------------------------------------------------------------
// Express app
// ---------------------------------------------------------------------------

const app = express();
const PORT = process.env.PORT || 3001;

app.use(
  cors({
    origin: ["http://localhost:5173", "http://localhost:5174"],
  })
);
app.use(express.json({ limit: "50mb" }));

// ---------------------------------------------------------------------------
// POST /api/review
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// POST /api/health — validate API key
// ---------------------------------------------------------------------------

app.post("/api/health", async (req: Request, res: Response): Promise<void> => {
  try {
    const apiKey = req.body.apiKey || process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      res.status(400).json({ error: "No API key provided." });
      return;
    }

    const client = new Anthropic({ apiKey });
    // Quick test: tiny request to validate the key
    await client.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 10,
      messages: [{ role: "user", content: "Hi" }],
    });

    res.json({ status: "ok", message: "API key is valid" });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    res.status(401).json({ error: `Invalid API key: ${message}` });
  }
});

// ---------------------------------------------------------------------------
// POST /api/review
// ---------------------------------------------------------------------------

app.post("/api/review", async (req: Request, res: Response): Promise<void> => {
  try {
    // Accept API key from request body (sent by frontend) or fallback to .env
    const apiKey = req.body.apiKey || process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      res.status(400).json({
        error:
          "No API key. Add your key in Settings page or set ANTHROPIC_API_KEY in .env",
      });
      return;
    }

    const { artworkImage, projectContext, referenceImages } =
      req.body as ReviewRequestBody & { apiKey?: string };

    if (!artworkImage || !projectContext) {
      res.status(400).json({
        error: "Missing required fields: artworkImage and projectContext",
      });
      return;
    }

    // Build image content blocks
    const imageBlocks: Anthropic.Messages.ImageBlockParam[] = [];

    // First image: the artwork being reviewed
    const artwork = parseDataUrl(artworkImage);
    imageBlocks.push({
      type: "image",
      source: {
        type: "base64",
        media_type: artwork.mediaType,
        data: artwork.data,
      },
    });

    // Reference images (up to 4)
    if (referenceImages && referenceImages.length > 0) {
      const refs = referenceImages.slice(0, 4);
      for (const refImg of refs) {
        const parsed = parseDataUrl(refImg);
        imageBlocks.push({
          type: "image",
          source: {
            type: "base64",
            media_type: parsed.mediaType,
            data: parsed.data,
          },
        });
      }
    }

    // Build message content: images first, then the text prompt
    const content: Anthropic.Messages.ContentBlockParam[] = [
      ...imageBlocks,
      {
        type: "text",
        text: buildUserPrompt(projectContext),
      },
    ];

    // Call Claude API
    const client = new Anthropic({ apiKey });
    const message = await client.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 4096,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: "user",
          content,
        },
      ],
    });

    // Extract text response
    const textBlock = message.content.find((b) => b.type === "text");
    if (!textBlock || textBlock.type !== "text") {
      res
        .status(500)
        .json({ error: "No text response received from Claude." });
      return;
    }

    // Parse JSON from Claude's response
    let review: unknown;
    try {
      review = JSON.parse(textBlock.text);
    } catch {
      // Try to extract JSON from the response if it contains extra text
      const jsonMatch = textBlock.text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        try {
          review = JSON.parse(jsonMatch[0]);
        } catch {
          res.status(500).json({
            error: "Failed to parse review JSON from Claude response.",
            raw: textBlock.text,
          });
          return;
        }
      } else {
        res.status(500).json({
          error: "Failed to parse review JSON from Claude response.",
          raw: textBlock.text,
        });
        return;
      }
    }

    res.json(review);
  } catch (err: unknown) {
    console.error("Review endpoint error:", err);
    const message =
      err instanceof Error ? err.message : "Unknown error occurred";
    res.status(500).json({ error: `Claude API error: ${message}` });
  }
});

// ---------------------------------------------------------------------------
// Start
// ---------------------------------------------------------------------------

app.listen(PORT, () => {
  console.log(`Art Director Review API running on http://localhost:${PORT}`);
});
