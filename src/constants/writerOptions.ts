import type { BrandProfileInput, ContentLength } from '../types/studio';

export interface WriterOption {
  id: string;
  label: string;
  myanmarLabel: string;
}

export const PLATFORM_OPTIONS: WriterOption[] = [
  { id: 'Facebook Post', label: 'Facebook Post', myanmarLabel: 'Facebook' },
  { id: 'TikTok / Reels Script', label: 'TikTok / Reels Script', myanmarLabel: 'TikTok / Reels' },
  { id: 'Instagram Caption', label: 'Instagram Caption', myanmarLabel: 'Instagram' },
  { id: 'Sales Ad Copy', label: 'Sales Ad Copy', myanmarLabel: 'Sales Ad' },
  { id: 'Blog / Long Article', label: 'Blog / Long Article', myanmarLabel: 'Article' },
];

export const WRITING_STYLE_OPTIONS: WriterOption[] = [
  { id: 'Storytelling', label: 'Storytelling', myanmarLabel: 'ပုံပြင်ဆန်ဆန်' },
  { id: 'AIDA Sales', label: 'AIDA Sales', myanmarLabel: 'AIDA အရောင်း' },
  { id: 'Educational', label: 'Educational', myanmarLabel: 'ဗဟုသုတမျှဝေ' },
  { id: 'Hook & Punchy', label: 'Hook & Punchy', myanmarLabel: 'တိုတိုထိမိ' },
  { id: 'Problem-Solution', label: 'Problem → Solution', myanmarLabel: 'ပြဿနာနှင့် အဖြေ' },
  { id: 'Poetic & Emotional', label: 'Poetic & Emotional', myanmarLabel: 'ရသမြောက်စာပေ' },
];

export const TONE_OPTIONS: WriterOption[] = [
  { id: 'Friendly & Warm', label: 'Friendly & Warm', myanmarLabel: 'နွေးထွေးရင်းနှီး' },
  { id: 'Professional & Trustworthy', label: 'Professional', myanmarLabel: 'ပရော်ဖက်ရှင်နယ်' },
  { id: 'Witty & Playful', label: 'Witty & Playful', myanmarLabel: 'ပေါ့ပါးပျော်ရွှင်' },
  { id: 'Luxury & Sophisticated', label: 'Luxury', myanmarLabel: 'ခမ်းနားသပ်ရပ်' },
  { id: 'Urgent / FOMO', label: 'Urgent / FOMO', myanmarLabel: 'အမြန်ဝယ်ချင်စိတ်' },
  { id: 'Inspiring & Motivational', label: 'Inspiring', myanmarLabel: 'စိတ်ခွန်အားပေး' },
];

export const LENGTH_OPTIONS: Array<{
  id: ContentLength;
  myanmarLabel: string;
  rangeLabel: string;
}> = [
  { id: 'short', myanmarLabel: 'တို', rangeLabel: '~100 words' },
  { id: 'medium', myanmarLabel: 'အနေတော်', rangeLabel: '~220 words' },
  { id: 'long', myanmarLabel: 'အရှည်', rangeLabel: '~500 words' },
];

export const CURATED_HASHTAG_PRESETS: string[] = [
  '#MyanmarContent',
  '#Yangon',
  '#Mandalay',
  '#OnlineShopMyanmar',
  '#MyanmarBusiness',
  '#StorytellingMM',
  '#LifestyleMyanmar',
  '#QualityFirst',
  '#PromotionMM',
  '#SupportLocalMM',
];

export const SAMPLE_BRAND_PROFILE: BrandProfileInput = {
  brandName: 'Shwe Yi Artisan Tea (ရွှေရည် လက်ဖက်ရည်ဆိုင်)',
  industry: 'Food & Beverage / Specialty Tea House',
  brandStory:
    'ရှမ်းပြည်နယ်တောင်ပိုင်း ပင်းတယတောင်တန်းမှ အော်ဂဲနစ်လက်ဖက်ခြောက်စစ်စစ်များကို နို့စိမ်းလတ်လတ်နှင့် ပေါင်းစပ်ဖန်တီးထားသော ခေတ်မီ မြန်မာ့လက်ဖက်ရည်ဆိုင်။',
  targetAudience:
    'ရန်ကုန်မြို့ရှိ အသက် ၂၀ မှ ၃၈ နှစ်ကြား ရုံးဝန်ထမ်းများ၊ Freelancer များနှင့် မိသားစုများ။',
  productsAndUsp:
    '• Signature Shwe Yi Milk Tea (သကြားလျှော့ လက်ဖက်နံ့မွှေးမွှေး)\n• Roasted Oolong Cheese Foam\n• Shan Green Tea Cold Brew\n• အိမ်လုပ် ရှမ်းပဲပုပ်မုန့်ကြွပ်နှင့် ကိတ်မုန့်များ',
  pricingAndOffers:
    'တစ်ခွက် ၃,၅၀၀ မှ ၅,၈၀၀ ကျပ်။ စနေ/တနင်္ဂနွေ မနက် ၉-၁၁ နာရီ တွဲမှာပါက ၁၅% Discount။',
  contactAndCta:
    'အမှတ် (၂၄)၊ စမ်းချောင်းလမ်း၊ ရန်ကုန်။\nMessenger သို့မဟုတ် 09-777-888-999 သို့ မှာယူနိုင်ပါသည်။',
  voiceGuidelines:
    'နွေးထွေးမြန်မာဆန်သော ဟန်သုံးပါ။ "စစ်မှန်မှု၊ လတ်ဆတ်မှု" ကို အသားပေးပါ။',
  defaultHashtags: ['#ShweYiTea', '#MyanmarTea', '#SanchaungCafe', '#ArtisanTeaMM'],
};
