import express from 'express';
import { GoogleGenAI, Type } from '@google/genai';

const app = express();
app.use(express.json({ limit: '18mb' }));

// Preserve original /api/* path when Vercel rewrites /api/(.*) -> /api?__path=$1
app.use((req, _res, next) => {
  const rawPath = req.query?.__path;
  const forwardedPath = Array.isArray(rawPath) ? rawPath[0] : rawPath;
  if (typeof forwardedPath === 'string' && forwardedPath.length > 0) {
    const cleanTarget = `/api/${forwardedPath.replace(/^\/+/, '')}`;
    if (!req.url.startsWith(cleanTarget)) {
      req.url = cleanTarget;
    }
  }
  next();
});

function getAiClient(req?: express.Request): GoogleGenAI {
  const customKey = req?.headers?.['x-gemini-api-key'];
  const resolvedKey =
    typeof customKey === 'string' && customKey.trim().length > 0
      ? customKey.trim()
      : undefined;

  if (!resolvedKey) {
    throw new Error(
      'ကျေးဇူးပြု၍ Header ညာဘက်ထောင့်ရှိ "API Key" ခလုတ်ကို နှိပ်၍ သင့်ကိုယ်ပိုင် Gemini API Key ကို ထည့်သွင်းပေးပါ။'
    );
  }
  return new GoogleGenAI({
    apiKey: resolvedKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isTransientHighDemandError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error);
  return (
    msg.includes('503') ||
    msg.includes('UNAVAILABLE') ||
    msg.toLowerCase().includes('high demand') ||
    msg.toLowerCase().includes('overloaded') ||
    msg.includes('429') ||
    msg.includes('RESOURCE_EXHAUSTED')
  );
}

function formatGeminiError(error: unknown, fallbackMessage: string): string {
  const raw = error instanceof Error ? error.message : String(error || fallbackMessage);
  if (raw.includes('503') || raw.includes('UNAVAILABLE') || raw.toLowerCase().includes('high demand')) {
    return 'AI Model တွင် ခေတ္တဝန်ុកက်များနေပါသည်။ ကျေးဇူးပြု၍ ခဏနေမှ ထပ်ကြိုးစားပါ။';
  }
  if (raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED')) {
    return 'API Key Quota ပြည့်သွားပါပြီ။ ကျေးဇူးပြု၍ သင့် Google AI Studio တွင် Quota စစ်ဆေးပါ သို့မဟုတ် Key အသစ်ပြောင်းသုံးပါ။';
  }
  if (raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID') || raw.includes('403') || raw.includes('API key not valid')) {
    return 'Gemini API Key မှားယွင်းနေပါသည် သို့မဟုတ် အလုပ်မလုပ်ပါ။ Header ရှိ "API Key" ခလုတ်ကို နှိပ်၍ Key မှန်ကန်စွာ ထည့်သွင်းထားကြောင်း စစ်ဆေးပေးပါ။';
  }
  return raw || fallbackMessage;
}

async function generateContentWithRetry(
  ai: GoogleGenAI,
  params: Omit<Parameters<GoogleGenAI['models']['generateContent']>[0], 'model'>
) {
  const primaryDelays = [700, 1600];
  let lastError: unknown;

  for (let attempt = 0; attempt <= primaryDelays.length; attempt++) {
    try {
      return await ai.models.generateContent({
        model: 'gemini-3.5-flash-lite',
        ...params,
      });
    } catch (error) {
      lastError = error;
      if (!isTransientHighDemandError(error)) {
        throw error;
      }
      if (attempt < primaryDelays.length) {
        await new Promise((resolve) => setTimeout(resolve, primaryDelays[attempt]));
      }
    }
  }

  // Fallback to gemini-3.5-flash-lite during temporary high-demand spikes
  try {
    return await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      ...params,
    });
  } catch (fallbackError) {
    throw fallbackError || lastError;
  }
}

interface BrandProfilePayload {
  brandName?: string;
  industry?: string;
  brandStory?: string;
  targetAudience?: string;
  productsAndUsp?: string;
  pricingAndOffers?: string;
  contactAndCta?: string;
  voiceGuidelines?: string;
  defaultHashtags?: string[];
}

interface BrandSourcePayload {
  sourceType?: string;
  title?: string;
  sourceUrl?: string;
  fileName?: string;
  extractedContent?: string;
}

function buildBrandContextBlock(
  brand?: BrandProfilePayload | null,
  sources?: BrandSourcePayload[] | null
): string {
  const hasSources = Array.isArray(sources) && sources.length > 0;
  if ((!brand || !brand.brandName) && !hasSources) {
    return 'No saved Brand Profile selected. Write general creative Myanmar copy focused purely on the user topic.';
  }

  const lines: string[] = [];

  if (brand && brand.brandName) {
    lines.push('[SAVED BRAND KNOWLEDGE BASE — USE THIS ACCURATELY & NATURALLY]');
    lines.push(`- Brand / Page Name: ${brand.brandName}`);
    if (brand.industry) lines.push(`- Industry / Category: ${brand.industry}`);
    if (brand.brandStory) lines.push(`- Brand Story & Mission: ${brand.brandStory}`);
    if (brand.targetAudience) lines.push(`- Target Audience: ${brand.targetAudience}`);
    if (brand.productsAndUsp) {
      lines.push(`- Products / Services & Key Selling Points (USP): ${brand.productsAndUsp}`);
    }
    if (brand.pricingAndOffers) {
      lines.push(`- Pricing / Promotions / Special Offers: ${brand.pricingAndOffers}`);
    }
    if (brand.contactAndCta) {
      lines.push(`- Contact Details & Preferred CTA: ${brand.contactAndCta}`);
    }
    if (brand.voiceGuidelines) {
      lines.push(`- Brand Voice & Tone Guidelines: ${brand.voiceGuidelines}`);
    }
    if (Array.isArray(brand.defaultHashtags) && brand.defaultHashtags.length > 0) {
      lines.push(`- Saved Brand Hashtags: ${brand.defaultHashtags.join(' ')}`);
    }
  }

  if (hasSources) {
    lines.push('');
    lines.push('[ATTACHED BRAND DOCUMENTS, IMAGES & LINKS FROM FIREBASE — GROUND FACTS IN THESE TOO]');
    for (const src of sources.slice(0, 12)) {
      const origin = src.fileName || src.sourceUrl || src.sourceType || 'Source';
      const content = (src.extractedContent || '').slice(0, 4000);
      if (!content) continue;
      lines.push(`--- Source: ${src.title || origin} (${src.sourceType || 'document'}) ---`);
      lines.push(content);
    }
  }

  return lines.join('\n');
}

interface WritingStyleProfilePayload {
  profileName?: string;
  authorBio?: string;
  toneAndCadence?: string;
  sampleTexts?: string;
}

interface WritingStyleSourcePayload {
  title?: string;
  extractedContent?: string;
}

function buildWritingStyleContextBlock(
  profile?: WritingStyleProfilePayload | null,
  sources?: WritingStyleSourcePayload[] | null
): string {
  const hasSources = Array.isArray(sources) && sources.length > 0;
  if ((!profile || !profile.profileName) && !hasSources && (!profile?.sampleTexts)) {
    return '';
  }

  const lines: string[] = [];
  lines.push('');
  lines.push('[WRITER VOICE & PAST WRITING STYLE SAMPLES TRAINING — STRICTLY STUDY AND MIMIC THIS EXACT WRITING VOICE]');
  if (profile && profile.profileName) {
    lines.push(`- Writer Style Profile Name: ${profile.profileName}`);
    if (profile.authorBio) lines.push(`- Author Bio: ${profile.authorBio}`);
    if (profile.toneAndCadence) lines.push(`- Tone & Rhythm Guidance: ${profile.toneAndCadence}`);
    if (profile.sampleTexts) lines.push(`- Writer Sample Text:\n${profile.sampleTexts}`);
  }

  if (hasSources) {
    lines.push('');
    lines.push('[PAST WRITING SAMPLE DOCUMENTS & ARTICLES UPLOADED BY WRITER — LEARN CADENCE, RHYTHM & VOCABULARY FROM THESE]');
    for (const src of sources.slice(0, 15)) {
      const content = (src.extractedContent || '').slice(0, 4000);
      if (!content) continue;
      lines.push(`--- Sample Writing: ${src.title || 'Writing Sample'} ---`);
      lines.push(content);
    }
  }

  lines.push('[INSTRUCTION: You must strictly adopt this writer\'s unique voice, sentence structure, flow, vocabulary, and emotional cadence in your generated output.]');
  return lines.join('\n');
}

function isSafePublicUrl(rawUrl: string): URL | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host.startsWith('127.') ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function extractGoogleDocId(url: URL): string | null {
  if (url.hostname.toLowerCase() !== 'docs.google.com') return null;
  const match = url.pathname.match(/\/document\/d\/([a-zA-Z0-9_-]+)/);
  return match ? match[1] : null;
}

function stripHtmlToText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

const EXTRACTED_SOURCE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    title: {
      type: Type.STRING,
      description: 'Concise descriptive title of this source (max 180 chars).',
    },
    summary: {
      type: Type.STRING,
      description: 'Concise 2-sentence Burmese summary of what brand information is contained here.',
    },
    extractedContent: {
      type: Type.STRING,
      description:
        'Detailed, well-organized extracted brand knowledge (products, prices, offers, audience, brand story, contact info, key visual copy/details) preserved accurately in Myanmar/English.',
    },
    suggestedFields: {
      type: Type.OBJECT,
      description: 'Optional extracted fields that can pre-fill a Brand Profile form.',
      properties: {
        brandName: { type: Type.STRING },
        industry: { type: Type.STRING },
        brandStory: { type: Type.STRING },
        targetAudience: { type: Type.STRING },
        productsAndUsp: { type: Type.STRING },
        pricingAndOffers: { type: Type.STRING },
        contactAndCta: { type: Type.STRING },
        voiceGuidelines: { type: Type.STRING },
        defaultHashtags: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
      },
    },
  },
  required: ['title', 'summary', 'extractedContent'],
};

const STYLE_EXTRACTED_SOURCE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    title: {
      type: Type.STRING,
      description: 'Concise descriptive title of this writing sample (max 180 chars).',
    },
    summary: {
      type: Type.STRING,
      description:
        'Concise 2-sentence Burmese analysis describing the author writing style, tone, pacing, and vocabulary in this sample.',
    },
    extractedContent: {
      type: Type.STRING,
      description:
        'Verbatim full text of the author past writing samples, articles, or posts preserved accurately in original Myanmar/English wording without paraphrasing (up to 14,000 chars).',
    },
  },
  required: ['title', 'summary', 'extractedContent'],
};

const MYANMAR_WRITER_SYSTEM_INSTRUCTION = `You are a master, elite Myanmar (Burmese) Creative Copywriter and Professional Content Director with decades of experience crafting top-tier social media campaigns, brand storytelling, and high-converting commercial copy.
Your output must be **exceptionally natural, sophisticated, emotionally resonant, and idiomatic Burmese (Unicode)** — completely avoiding stiff, literal, machine-translated phrasing or shallow templates.

STRICT CRAFT & STYLE GUIDELINES:
1. **Zero Robotic / Literal Burmese**: Never use clumsy direct translations (avoid awkward phrasings like "သင့်အတွက် ကျွန်ုပ်တို့မှ တင်ဆက်လိုက်သည်" or robotic bullet listings). Write with the rich cadence, flow, and emotional depth of a seasoned local copywriter.
2. **Deep Emotional & Sensory Resonance**: 
   - Hook the reader instantly with powerful, relatable human situations, curiosity gaps, or vivid imagery.
   - Use natural Myanmar literary or warm conversational tone depending on the requested style (e.g., warm spoken particles like နော်၊ လေး၊ ဗျာ for social media; polished editorial prose for luxury/professional).
3. **Meticulous Brand Grounding**:
   - Seamlessly weave in the Brand Profile details, unique selling points (USPs), real benefits, and pricing/offers naturally into the narrative rather than robotic listing.
   - Respect brand voice guidelines strictly.
4. **Professional Formatting**:
   - **Hook**: Magnetic, scroll-stopping opening lines.
   - **Body**: Well-structured, evocative paragraphs with smooth transitions and scannable visual pacing.
   - **CTA**: Persuasive, warm, and clear calls-to-action utilizing brand contact details.
   - **Hashtags**: Relevant and clean \`#\` hashtags.
5. **Length Standards**:
   - \`short\`: Crisp, punchy, and highly engaging.
   - \`medium\`: Richly detailed, immersive 3–5 paragraph post with natural storytelling flow.
   - \`long\`: Comprehensive, deeply persuasive editorial piece or thorough storytelling article.`;

const CONTENT_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    title: {
      type: Type.STRING,
      description: 'A short, descriptive Burmese title summarizing this content piece (under 80 characters).',
    },
    hook: {
      type: Type.STRING,
      description: 'Scroll-stopping opening hook line(s) in natural Myanmar.',
    },
    body: {
      type: Type.STRING,
      description: 'The main creative Myanmar content body (excluding the hook and closing CTA, well formatted with line breaks).',
    },
    cta: {
      type: Type.STRING,
      description: 'Closing Call-To-Action in natural Myanmar, weaving in brand contact details when available.',
    },
    hashtags: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'List of hashtags starting with #.',
    },
    writerNote: {
      type: Type.STRING,
      description: 'A brief 1-sentence Burmese editorial note explaining the creative angle used.',
    },
  },
  required: ['title', 'hook', 'body', 'cta', 'hashtags', 'writerNote'],
};

app.get('/api/health', (req, res) => {
  const customKey = req?.headers?.['x-gemini-api-key'];
  res.json({ ok: true, hasApiKey: typeof customKey === 'string' && customKey.trim().length > 0 });
});

app.post('/api/brand/extract-source', async (req, res) => {
  try {
    const {
      sourceType,
      extractionMode = 'brand',
      fileName = '',
      mimeType = '',
      base64Data = '',
      url = '',
    } = req.body ?? {};
    const isStyleMode = extractionMode === 'style';

    if (!['pdf', 'image', 'google_doc', 'website'].includes(sourceType)) {
      res.status(400).json({ error: 'မမှန်ကန်သော Source အမျိုးအစား ဖြစ်နေပါသည်။' });
      return;
    }

    const ai = getAiClient(req);

    if (sourceType === 'pdf' || sourceType === 'image') {
      const allowedMimes =
        sourceType === 'pdf' ? ['application/pdf'] : ['image/png', 'image/jpeg'];
      const normalizedMime = mimeType === 'image/jpg' ? 'image/jpeg' : mimeType;

      if (!allowedMimes.includes(normalizedMime)) {
        res.status(400).json({
          error:
            sourceType === 'pdf'
              ? 'PDF (.pdf) ဖိုင်သာ တင်သွင်းနိုင်ပါသည်။'
              : 'PNG သို့မဟုတ် JPEG (.png, .jpg, .jpeg) ပုံများသာ တင်သွင်းနိုင်ပါသည်။',
        });
        return;
      }

      if (typeof base64Data !== 'string' || !base64Data.trim()) {
        res.status(400).json({ error: 'ဖိုင်ဒေတာ မတွေ့ရှိပါ။' });
        return;
      }

      if (base64Data.length > 14_500_000) {
        res.status(400).json({ error: 'ဖိုင်အရွယ်အစား 10MB ထက် မကျော်လွန်ရပါ။' });
        return;
      }

      const instructionPrompt = isStyleMode
        ? sourceType === 'pdf'
          ? `Read this PDF ("${fileName || 'writing-sample.pdf'}") containing past articles or posts by a content writer. Transcribe the writer's actual Myanmar/English prose verbatim (keeping exact phrasing, punctuation, sentence breaks, and voice up to 14,000 characters) into extractedContent, and write a concise 2-sentence Burmese analysis of the writing style and cadence in summary.`
          : `Read ALL visible copywriting text (Myanmar and English) in this image ("${fileName || 'writing-sample'}") verbatim into extractedContent so AI can study this writer's phrasing, hooks, rhythm, and tone. Write a concise 2-sentence Burmese analysis of the writing style in summary.`
        : sourceType === 'pdf'
          ? `Analyze this brand PDF document ("${fileName || 'brand-document.pdf'}"). Extract ALL useful brand facts, company story, target customers, products/services, unique selling points, pricing/promotions, contact details, tone of voice, and key selling points accurately in their original Myanmar/English wording. Keep extractedContent thorough (up to 12,000 characters) and summarize concisely in Burmese.`
          : `Analyze this brand image ("${fileName || 'brand-image'}") thoroughly. Read EVERY visible text (both Myanmar and English—product names, prices, promotions, phone numbers, addresses, taglines, ingredients/benefits) and describe key visual brand cues/mood. Organize all extracted facts cleanly into extractedContent and summarize concisely in Burmese.`;

      const response = await generateContentWithRetry(ai, {
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: normalizedMime,
                data: base64Data,
              },
            },
            { text: instructionPrompt },
          ],
        },
        config: {
          systemInstruction: isStyleMode
            ? 'You are a Literary Style & Copywriting Archivist for a Myanmar Content Studio. Preserve the author wording verbatim so their authentic voice and rhythm can be studied.'
            : 'You are a Brand Knowledge Analyst for a Myanmar Content Studio. Extract accurate, structured brand facts without inventing numbers or claims not present in the source.',
          responseMimeType: 'application/json',
          responseSchema: isStyleMode ? STYLE_EXTRACTED_SOURCE_SCHEMA : EXTRACTED_SOURCE_SCHEMA,
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new Error('ဖိုင်မှ အချက်အလက် ထုတ်ယူ၍ မရပါ။');
      }
      res.json(JSON.parse(rawText));
      return;
    }

    const parsedUrl = isSafePublicUrl(url);
    if (!parsedUrl) {
      res.status(400).json({ error: 'http:// သို့မဟုတ် https:// ပါဝင်သော Link အမှန်ကို ထည့်သွင်းပေးပါ။' });
      return;
    }

    let rawSourceText = '';
    const docId = extractGoogleDocId(parsedUrl);

    if (sourceType === 'google_doc' && docId) {
      try {
        const exportRes = await fetch(`https://docs.google.com/document/d/${docId}/export?format=txt`, {
          signal: AbortSignal.timeout(10000),
        });
        if (exportRes.ok) {
          const textBody = await exportRes.text();
          if (textBody && !textBody.trim().startsWith('<!DOCTYPE html') && !textBody.includes('accounts.google.com')) {
            rawSourceText = textBody.slice(0, 28000);
          }
        }
      } catch {
        // Fall through to urlContext / error handling
      }
    }

    if (!rawSourceText) {
      try {
        const urlReadResponse = await generateContentWithRetry(ai, {
          contents: isStyleMode
            ? `Read the full article or post text at this URL and transcribe the author's prose verbatim without paraphrasing: ${parsedUrl.toString()}`
            : `Read the full content at this URL and transcribe/extract all brand information, company details, products, services, prices, promotions, target audience, and contact info verbatim without adding outside facts: ${parsedUrl.toString()}`,
          config: {
            tools: [{ urlContext: {} }],
          },
        });
        const fetchedText = (urlReadResponse.text ?? '').trim();
        if (fetchedText && fetchedText.length > 40) {
          rawSourceText = fetchedText.slice(0, 28000);
        }
      } catch {
        // Fallback to direct HTTP fetch below
      }
    }

    if (!rawSourceText && sourceType === 'website') {
      try {
        const pageRes = await fetch(parsedUrl.toString(), {
          signal: AbortSignal.timeout(10000),
          headers: { 'User-Agent': 'Mozilla/5.0 (compatible; KalaungStudio/1.0)' },
        });
        if (pageRes.ok) {
          const html = await pageRes.text();
          const stripped = stripHtmlToText(html);
          if (stripped.length > 40) {
            rawSourceText = stripped.slice(0, 28000);
          }
        }
      } catch {
        // Ignore fetch errors and report cleanly below
      }
    }

    if (!rawSourceText || rawSourceText.length < 25) {
      res.status(400).json({
        error:
          sourceType === 'google_doc'
            ? 'Google Doc ကို ဖတ်ရှု၍ မရပါ။ Google Doc Share settings တွင် "Anyone with the link" ဖွင့်ထားကြောင်း စစ်ဆေးပါ (သို့မဟုတ်) PDF အဖြစ် Download လုပ်ပြီး တင်သွင်းနိုင်ပါသည်။'
            : 'Website Link မှ အချက်အလက် ဖတ်ရှု၍ မရပါ။ Link မှန်ကန်ပြီး Public ဝင်ကြည့်နိုင်သော စာမျက်နှာဖြစ်ကြောင်း စစ်ဆေးပါ။',
      });
      return;
    }

    try {
      const structuredResponse = await generateContentWithRetry(ai, {
        contents: isStyleMode
          ? `URL: ${parsedUrl.toString()}

[RETRIEVED WRITING SAMPLE TEXT]
${rawSourceText}

Preserve the author's actual prose/posts verbatim into extractedContent (up to 14,000 chars, keeping original phrasing and line breaks) and summarize the author's writing style, tone, and rhythm in Burmese.`
          : `URL: ${parsedUrl.toString()}

[RETRIEVED SOURCE TEXT]
${rawSourceText}

Organize all accurate brand knowledge from this retrieved text into the JSON schema (keep extractedContent comprehensive up to 12,000 chars, summarize in Burmese, and populate suggestedFields where clear).`,
        config: {
          systemInstruction: isStyleMode
            ? 'You are a Literary Style & Copywriting Archivist for a Myanmar Content Studio. Preserve the author wording verbatim so their voice can be studied.'
            : 'You are a Brand Knowledge Analyst for a Myanmar Content Studio. Structure only verified facts present in the retrieved text.',
          responseMimeType: 'application/json',
          responseSchema: isStyleMode ? STYLE_EXTRACTED_SOURCE_SCHEMA : EXTRACTED_SOURCE_SCHEMA,
        },
      });

      const structuredText = (structuredResponse.text ?? '').trim();
      if (!structuredText) {
        throw new Error('Link မှ အချက်အလက် စုစည်း၍ မရပါ။');
      }
      res.json(JSON.parse(structuredText));
    } catch (structuredErr) {
      if (isTransientHighDemandError(structuredErr) && rawSourceText.trim().length > 0) {
        const firstLine = rawSourceText.split(/\r?\n/).find((l) => l.trim().length > 0)?.trim() || '';
        res.json({
          title: (firstLine || parsedUrl.hostname).slice(0, 160),
          summary:
            sourceType === 'google_doc'
              ? 'Google Doc မှ စာသားအချက်အလက်များကို တိုက်ရိုက်ဖတ်ရှု သိမ်းဆည်းထားပါသည်။'
              : 'Website မှ စာသားအချက်အလက်များကို တိုက်ရိုက်ဖတ်ရှု သိမ်းဆည်းထားပါသည်။',
          extractedContent: rawSourceText.trim().slice(0, 14500),
        });
        return;
      }
      throw structuredErr;
    }
  } catch (error) {
    console.error('Error in /api/brand/extract-source:', error);
    res.status(500).json({ error: formatGeminiError(error, 'Brand source extraction failed.') });
  }
});

app.post('/api/content/generate', async (req, res) => {
  try {
    const {
      brandProfile,
      brandSources = [],
      writingStyleProfile,
      writingStyleSources = [],
      platform = 'Facebook Post',
      writingStyle = 'Storytelling',
      tone = 'Friendly & Warm',
      topic,
      extraBrief = '',
      length = 'medium',
      hashtags = [],
      autoGenerateHashtags = true,
      includeContactCta = true,
    } = req.body ?? {};

    if (!topic || typeof topic !== 'string' || !topic.trim()) {
      res.status(400).json({ error: 'အကြောင်းအရာ (Topic) ကို ထည့်သွင်းပေးပါ။' });
      return;
    }

    const ai = getAiClient(req);
    const brandBlock = buildBrandContextBlock(brandProfile, brandSources);
    const styleBlock = buildWritingStyleContextBlock(writingStyleProfile, writingStyleSources);
    const cleanUserHashtags = Array.isArray(hashtags)
      ? hashtags
          .filter((h): h is string => typeof h === 'string' && h.trim().length > 0)
          .map((h) => (h.trim().startsWith('#') ? h.trim() : `#${h.trim()}`))
      : [];

    const prompt = `${brandBlock}
${styleBlock}

[CONTENT BRIEF]
- Platform / Format: ${platform}
- Topic / Main Subject (အကြောင်းအရာ): ${topic.trim()}
- Extra Angle / Today's Specific Notes: ${extraBrief.trim() || 'None'}
- Writing Style (ရေးသားဟန်): ${writingStyle}
- Tone of Voice (လေသံ): ${tone}
- Target Length (စာအရှည်): ${length}
- Include Brand Contact Details in CTA: ${includeContactCta ? 'Yes, if provided in Brand Knowledge Base' : 'No, keep CTA general'}
- User-Selected Hashtags: ${cleanUserHashtags.length > 0 ? cleanUserHashtags.join(' ') : 'None specified'}
- Auto-Suggest Relevant Hashtags: ${autoGenerateHashtags ? 'Yes — include user-selected hashtags plus 3 to 6 relevant Myanmar/English #hashtags' : 'No — strictly use only the user-selected hashtags'}

Write an original, high-craft Myanmar creative content piece fulfilling every requirement above.`;

    const response = await generateContentWithRetry(ai, {
      contents: prompt,
      config: {
        systemInstruction: MYANMAR_WRITER_SYSTEM_INSTRUCTION,
        responseMimeType: 'application/json',
        responseSchema: CONTENT_RESPONSE_SCHEMA,
      },
    });

    const rawText = (response.text ?? '').trim();
    if (!rawText) {
      throw new Error('Model returned an empty response.');
    }

    const parsed = JSON.parse(rawText);
    res.json(parsed);
  } catch (error) {
    console.error('Error in /api/content/generate:', error);
    res.status(500).json({ error: formatGeminiError(error, 'Content generation failed.') });
  }
});

app.post('/api/content/refine', async (req, res) => {
  try {
    const {
      brandProfile,
      brandSources = [],
      writingStyleProfile,
      writingStyleSources = [],
      currentDraft,
      refineAction = 'more_creative',
      customInstruction = '',
      writingStyle = 'Storytelling',
      tone = 'Friendly & Warm',
      length = 'medium',
    } = req.body ?? {};

    if (!currentDraft || typeof currentDraft.body !== 'string') {
      res.status(400).json({ error: 'ပြန်လည်ပြင်ဆင်မည့် Content မရှိသေးပါ။' });
      return;
    }

    const actionDescriptions: Record<string, string> = {
      stronger_hook: 'Rewrite the Hook to be dramatically more scroll-stopping and emotionally intriguing while keeping the brand facts accurate.',
      shorter: 'Tighten and condense the content into a crisp, punchy short-form Myanmar post without losing key Brand USPs.',
      more_creative: 'Reimagine the creative angle with fresher Burmese imagery, storytelling flair, and stronger rhythm.',
      harder_sales: 'Sharpen the persuasion and urgency (AIDA / conversion focus) so readers want to inquire or buy immediately.',
      softer_warm: 'Make the Burmese tone warmer, more conversational, empathetic, and community-oriented.',
      custom: customInstruction.trim() || 'Improve clarity, flow, and emotional resonance in natural Burmese.',
    };

    const ai = getAiClient(req);
    const brandBlock = buildBrandContextBlock(brandProfile, brandSources);
    const styleBlock = buildWritingStyleContextBlock(writingStyleProfile, writingStyleSources);

    const prompt = `${brandBlock}
${styleBlock}

[EXISTING DRAFT TO REFINE]
Title: ${currentDraft.title || ''}
Hook: ${currentDraft.hook || ''}
Body: ${currentDraft.body || ''}
CTA: ${currentDraft.cta || ''}
Hashtags: ${Array.isArray(currentDraft.hashtags) ? currentDraft.hashtags.join(' ') : ''}

[REFINEMENT INSTRUCTION]
- Goal: ${actionDescriptions[refineAction] || actionDescriptions.more_creative}
- Writing Style: ${writingStyle}
- Tone: ${tone}
- Length: ${length}
${customInstruction.trim() ? `- Custom User Request: ${customInstruction.trim()}` : ''}

Produce the improved Myanmar content version keeping saved Brand data accurate.`;

    const response = await generateContentWithRetry(ai, {
      contents: prompt,
      config: {
        systemInstruction: MYANMAR_WRITER_SYSTEM_INSTRUCTION,
        responseMimeType: 'application/json',
        responseSchema: CONTENT_RESPONSE_SCHEMA,
      },
    });

    const rawText = (response.text ?? '').trim();
    if (!rawText) {
      throw new Error('Model returned an empty response.');
    }

    const parsed = JSON.parse(rawText);
    res.json(parsed);
  } catch (error) {
    console.error('Error in /api/content/refine:', error);
    res.status(500).json({ error: formatGeminiError(error, 'Content refinement failed.') });
  }
});

app.post('/api/brand/suggest-topics', async (req, res) => {
  try {
    const { brandProfile, brandSources = [] } = req.body ?? {};
    const ai = getAiClient(req);
    const brandBlock = buildBrandContextBlock(brandProfile, brandSources);

    const response = await generateContentWithRetry(ai, {
      contents: `${brandBlock}

Based on this saved Brand Knowledge Base and attached Brand Sources, suggest 5 specific, engaging, high-converting Myanmar content topic ideas (each with a short topic title and recommended writing style).`,
      config: {
        systemInstruction:
          'You are a senior Myanmar social media strategist. Return practical, creative topic ideas in natural Burmese tailored to the brand.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            ideas: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  topic: { type: Type.STRING, description: 'Specific Myanmar topic prompt ready to write about.' },
                  angle: { type: Type.STRING, description: 'Short 1-line creative angle description in Burmese.' },
                  recommendedStyle: { type: Type.STRING, description: 'Recommended style name.' },
                },
                required: ['topic', 'angle', 'recommendedStyle'],
              },
            },
          },
          required: ['ideas'],
        },
      },
    });

    const rawText = (response.text ?? '{"ideas":[]}').trim();
    res.json(JSON.parse(rawText));
  } catch (error) {
    console.error('Error in /api/brand/suggest-topics:', error);
    res.status(500).json({ error: formatGeminiError(error, 'Topic suggestion failed.') });
  }
});

app.post('/api/calendar/plan', async (req, res) => {
  try {
    const {
      brandProfile,
      brandSources = [],
      startDate,
      days = 7,
      campaignGoal = '',
      platforms = [],
    } = req.body ?? {};

    const safeDays = Math.min(14, Math.max(3, Math.trunc(Number(days) || 7)));
    const baseDate =
      typeof startDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(startDate.trim())
        ? new Date(`${startDate.trim()}T00:00:00`)
        : new Date();

    const dateList: string[] = [];
    for (let i = 0; i < safeDays; i++) {
      const d = new Date(baseDate);
      d.setDate(baseDate.getDate() + i);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      dateList.push(`${yyyy}-${mm}-${dd}`);
    }

    const allowedPlatforms = [
      'Facebook Post',
      'TikTok / Reels Script',
      'Instagram Caption',
      'Sales Ad Copy',
      'Blog / Long Article',
    ];
    const selectedPlatforms = Array.isArray(platforms)
      ? platforms.filter((p) => typeof p === 'string' && allowedPlatforms.includes(p))
      : [];
    const targetPlatforms =
      selectedPlatforms.length > 0
        ? selectedPlatforms
        : ['Facebook Post', 'TikTok / Reels Script', 'Instagram Caption', 'Sales Ad Copy'];

    const ai = getAiClient(req);
    const brandBlock = buildBrandContextBlock(brandProfile, brandSources);

    const response = await generateContentWithRetry(ai, {
      contents: `${brandBlock}

[CONTENT CALENDAR REQUEST]
- Schedule Dates (${safeDays} days): ${dateList.join(', ')}
- Allowed Platforms: ${targetPlatforms.join(', ')}
- Allowed Writing Styles: Storytelling, AIDA Sales, Educational, Hook & Punchy, Problem-Solution, Poetic & Emotional
- Campaign Theme / Focus: ${typeof campaignGoal === 'string' && campaignGoal.trim() ? campaignGoal.trim() : 'Balanced weekly mix of brand awareness, customer value, storytelling, and direct sales'}

Generate exactly ${safeDays} scheduled Myanmar content calendar entries, one for each date listed above in order.
Make titles short and clear in Burmese, topics specific and ready for copywriting, vary platforms and writing styles naturally across the week, and add a concise 1-line creative note in Burmese.`,
      config: {
        systemInstruction:
          'You are a senior Myanmar social media strategist and editorial planner. Build realistic, high-converting content calendars in natural Burmese tailored to the provided Brand Knowledge Base.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            items: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  scheduledDate: {
                    type: Type.STRING,
                    description: 'Date in YYYY-MM-DD format.',
                  },
                  title: {
                    type: Type.STRING,
                    description: 'Short Burmese title for the calendar slot.',
                  },
                  topic: {
                    type: Type.STRING,
                    description: 'Detailed Burmese topic brief ready to send to the Content Writer.',
                  },
                  platform: {
                    type: Type.STRING,
                    description: 'One of the allowed platforms.',
                  },
                  writingStyle: {
                    type: Type.STRING,
                    description: 'One of the allowed writing styles.',
                  },
                  notes: {
                    type: Type.STRING,
                    description: 'Short 1-line Burmese note (visual idea, offer, or angle).',
                  },
                },
                required: ['scheduledDate', 'title', 'topic', 'platform', 'writingStyle', 'notes'],
              },
            },
          },
          required: ['items'],
        },
      },
    });

    const rawText = (response.text ?? '{"items":[]}').trim();
    const parsed = JSON.parse(rawText) as { items?: Array<Record<string, string>> };
    const normalizedItems = (Array.isArray(parsed.items) ? parsed.items : [])
      .slice(0, safeDays)
      .map((item, idx) => ({
        scheduledDate: dateList[idx] || dateList[0],
        title: String(item?.title || '').trim().slice(0, 180) || `Day ${idx + 1} Content`,
        topic: String(item?.topic || '').trim().slice(0, 480) || String(item?.title || ''),
        platform: allowedPlatforms.includes(item?.platform)
          ? item.platform
          : targetPlatforms[idx % targetPlatforms.length],
        writingStyle: String(item?.writingStyle || 'Storytelling').trim().slice(0, 80),
        notes: String(item?.notes || '').trim().slice(0, 500),
      }));

    res.json({ items: normalizedItems });
  } catch (error) {
    console.error('Error in /api/calendar/plan:', error);
    res.status(500).json({ error: formatGeminiError(error, 'Calendar planning failed.') });
  }
});

// Always return JSON on unhandled Express errors (prevents plain-text 500s)
app.use(
  (
    err: unknown,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction
  ) => {
    console.error('Unhandled API error:', err);
    const status =
      typeof err === 'object' &&
      err !== null &&
      'status' in err &&
      typeof (err as { status: unknown }).status === 'number'
        ? (err as { status: number }).status
        : 500;
    const message =
      status === 413
        ? 'တင်သွင်းသော ဖိုင်အရွယ်အစား ကြီးလွန်းနေပါသည်။ ပိုသေးသော ဖိုင်ကို ရွေးချယ်ပေးပါ။'
        : formatGeminiError(err, 'Server processing error.');
    res.status(status).json({ error: message });
  }
);

export default app;
