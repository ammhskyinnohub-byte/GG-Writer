import type { BrandProfileInput, ContentLength } from '../types/studio';

export interface WriterOption {
  id: string;
  label: string;
  myanmarLabel: string;
  description: string;
}

export const PLATFORM_OPTIONS: WriterOption[] = [
  {
    id: 'Facebook Post',
    label: 'Facebook Post',
    myanmarLabel: 'Facebook ပို့စ်',
    description: 'Engagement နှင့် Share များစေမည့် Facebook စာသားပုံစံ',
  },
  {
    id: 'TikTok / Reels Script',
    label: 'TikTok / Reels Script',
    myanmarLabel: 'TikTok / Reels ဗီဒီယိုစာသား',
    description: '၃ စက္ကန့်အတွင်း Hook မိမည့် Short Video Script',
  },
  {
    id: 'Instagram Caption',
    label: 'Instagram Caption',
    myanmarLabel: 'Instagram Caption',
    description: 'Visual နှင့် တွဲဖက်ဖတ်ရှုရန် သပ်ရပ်သော စာသား',
  },
  {
    id: 'Sales Ad Copy',
    label: 'Sales Ad Copy',
    myanmarLabel: 'အရောင်းကြော်ငြာစာသား',
    description: 'Boost / Ads run ရန် Conversion ဦးစားပေးစာသား',
  },
  {
    id: 'Blog / Long Article',
    label: 'Blog / Long Article',
    myanmarLabel: 'ဆောင်းပါး / Story အရှည်',
    description: 'အတွေးအမြင်နှင့် ဗဟုသုတ အသေးစိတ် မျှဝေဟန်',
  },
];

export const WRITING_STYLE_OPTIONS: WriterOption[] = [
  {
    id: 'Storytelling',
    label: 'Storytelling',
    myanmarLabel: 'ပုံပြင်ဆန်ဆန် (Storytelling)',
    description: 'ဖြစ်ရပ်မှန်၊ ခံစားချက်နှင့် ဇာတ်လမ်းလေးဖြင့် ဆွဲဆောင်ရေး',
  },
  {
    id: 'AIDA Sales',
    label: 'AIDA Sales',
    myanmarLabel: 'အရောင်းမြှင့်တင်ရေး (AIDA)',
    description: 'Attention → Interest → Desire → Action အဆင့်ဆင့် သွားဟန်',
  },
  {
    id: 'Educational',
    label: 'Educational / Value-First',
    myanmarLabel: 'ဗဟုသုတမျှဝေဟန် (Value)',
    description: 'စာဖတ်သူအတွက် အကျိုးရှိမည့် Tips များကို ပေးရင်း Brand မိတ်ဆက်ဟန်',
  },
  {
    id: 'Hook & Punchy',
    label: 'Hook & Punchy',
    myanmarLabel: 'ခပ်မိုက်မိုက်တိုတို (Punchy)',
    description: 'ပထမဆုံးစာကြောင်းတင် ထိမိပြီး သွက်လက်မြန်ဆန်သော ဟန်',
  },
  {
    id: 'Problem-Solution',
    label: 'Problem → Solution',
    myanmarLabel: 'ပြဿနာနှင့် အဖြေရှာပေးဟန်',
    description: 'Customer ကြုံနေရသော အခက်အခဲကို ထောက်ပြပြီး အဖြေပေးဟန်',
  },
  {
    id: 'Poetic & Emotional',
    label: 'Poetic & Emotional',
    myanmarLabel: 'ရသမြောက် စာပေဟန်',
    description: 'စကားလုံးအလှအပနှင့် နှလုံးသားကို ထိရှစေမည့် အရေးအသား',
  },
];

export const TONE_OPTIONS: WriterOption[] = [
  {
    id: 'Friendly & Warm',
    label: 'Friendly & Warm',
    myanmarLabel: 'ရင်းနှီးနွေးထွေးသော',
    description: 'သူငယ်ချင်းလို စကားပြောဟန် (နော် / လေး / ဗျ)',
  },
  {
    id: 'Professional & Trustworthy',
    label: 'Professional & Trustworthy',
    myanmarLabel: 'ပရော်ဖက်ရှင်နယ်',
    description: 'ယုံကြည်စိတ်ချရပြီး တည်ငြိမ်သပ်ရပ်သော ဟန်',
  },
  {
    id: 'Witty & Playful',
    label: 'Witty & Playful',
    myanmarLabel: 'ဟာသနှော ပျော်ရွှင်သော',
    description: 'ခေတ်လူငယ်အကြိုက် ပေါ့ပါးသွက်လက်သော ဟန်',
  },
  {
    id: 'Luxury & Sophisticated',
    label: 'Luxury & Sophisticated',
    myanmarLabel: 'အဆင့်အတန်းမြင့် ခမ်းနားသော',
    description: 'Premium Brand များအတွက် ကျက်သရေရှိသော ဟန်',
  },
  {
    id: 'Urgent / FOMO',
    label: 'Urgent / FOMO',
    myanmarLabel: 'အချိန်မီဝယ်ချင်စိတ် (Urgent)',
    description: 'Limited Offer များအတွက် တိုက်တွန်းအားကောင်းသော ဟန်',
  },
  {
    id: 'Inspiring & Motivational',
    label: 'Inspiring & Motivational',
    myanmarLabel: 'စိတ်ဓာတ်ခွန်အားပေးသော',
    description: 'အကောင်းမြင်စိတ်နှင့် လှုံ့ဆော်မှုပေးသော ဟန်',
  },
];

export const LENGTH_OPTIONS: Array<{
  id: ContentLength;
  myanmarLabel: string;
  rangeLabel: string;
  description: string;
}> = [
  {
    id: 'short',
    myanmarLabel: 'တိုတို (Short)',
    rangeLabel: '~80–120 words',
    description: 'Caption ခပ်တိုတိုနှင့် ထိမိသော Hook',
  },
  {
    id: 'medium',
    myanmarLabel: 'အနေတော် (Medium)',
    rangeLabel: '~180–280 words',
    description: 'Facebook / IG ပို့စ်အတွက် အကောင်းဆုံးအရှည်',
  },
  {
    id: 'long',
    myanmarLabel: 'အသေးစိတ် (Long)',
    rangeLabel: '~400–650 words',
    description: 'Storytelling နှင့် ဆောင်းပါးအရှည်',
  },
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
    'ရှမ်းပြည်နယ်တောင်ပိုင်း ပင်းတယတောင်တန်းမှ အော်ဂဲနစ်လက်ဖက်ခြောက်စစ်စစ်များကို နို့စိမ်းလတ်လတ်နှင့် ပေါင်းစပ်ဖန်တီးထားသော ခေတ်မီ မြန်မာ့လက်ဖက်ရည်ဆိုင်။ ရိုးရာအရသာမပျက်ဘဲ သန့်ရှင်းသပ်ရပ်သော ပတ်ဝန်းကျင်တွင် အလုပ်လုပ်ရင်းဖြစ်စေ၊ မိတ်ဆွေများနှင့်ဖြစ်စေ အေးအေးဆေးဆေး သောက်သုံးနိုင်ရန် ရည်ရွယ်သည်။',
  targetAudience:
    'ရန်ကုန်မြို့ရှိ အသက် ၂၀ မှ ၃၈ နှစ်ကြား ရုံးဝန်ထမ်းများ၊ Freelancer များ၊ ကော်ဖီ/လက်ဖက်ရည် အရသာကောင်းကောင်းကြိုက်သူများနှင့် မိသားစုများ။',
  productsAndUsp:
    '• Signature Shwe Yi Milk Tea (သကြားလျှော့ပြီး လက်ဖက်နံ့မွှေးမွှေး)\n• Roasted Oolong Cheese Foam\n• Shan Green Tea Cold Brew\n• အိမ်လုပ် ရှမ်းပဲပုပ်မုန့်ကြွပ်နှင့် ကိတ်မုန့်များ\nအားသာချက်: ဓာတုအနံ့အရသာ လုံးဝမပါ၊ နေ့စဉ်လတ်ဆတ်စွာ နှပ်ထားသော လက်ဖက်ရည်။',
  pricingAndOffers:
    'တစ်ခွက်လျှင် ၃,၅၀၀ ကျပ်မှ ၅,၈၀၀ ကျပ်အထိ။ ရုံးပိတ်ရက် စနေ/တနင်္ဂနွေ မနက် ၉ နာရီမှ ၁၁ နာရီအတွင်း မုန့်နှင့်တွဲမှာပါက ၁၅% Discount။',
  contactAndCta:
    'ဆိုင်လိပ်စာ - အမှတ် (၂၄)၊ စမ်းချောင်းလမ်း၊ စမ်းချောင်းမြို့နယ်၊ ရန်ကုန်။\nDelivery မှာယူရန် Page Messenger သို့မဟုတ် 09-777-888-999 သို့ ဆက်သွယ်နိုင်ပါသည်။',
  voiceGuidelines:
    'နွေးထွေးပြီး မြန်မာဆန်ဆန် ခေတ်မီသော အရေးအသားသုံးပါ။ "ဈေးအပေါဆုံး" ကဲ့သို့ စကားလုံးများ ရှောင်ပြီး "စစ်မှန်မှု၊ လတ်ဆတ်မှု၊ စိတ်အပန်းပြေမှု" ကို အသားပေးပါ။',
  defaultHashtags: ['#ShweYiTea', '#MyanmarTea', '#SanchaungCafe', '#ArtisanTeaMM'],
};
