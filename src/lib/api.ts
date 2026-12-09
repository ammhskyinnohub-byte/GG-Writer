export async function postApiJson<T>(url: string, payload: unknown): Promise<T> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const rawText = await response.text();
  let parsed: (T & { error?: string }) | null = null;

  if (rawText.trim()) {
    try {
      parsed = JSON.parse(rawText) as T & { error?: string };
    } catch {
      parsed = null;
    }
  }

  if (!response.ok) {
    if (parsed?.error) {
      throw new Error(parsed.error);
    }
    if (response.status === 413) {
      throw new Error('တင်သွင်းသော ဖိုင်အရွယ်အစား ကြီးလွန်းနေပါသည်။ 3MB အောက် ဖိုင်ကို စမ်းကြည့်ပါ။');
    }
    if (rawText.includes('A server error has occurred') || response.status >= 500) {
      throw new Error(
        'Server ချိတ်ဆက်မှု အမှားအယွင်း ဖြစ်နေပါသည်။ Environment Variables တွင် GEMINI_API_KEY ထည့်ထားခြင်း ရှိ/မရှိ စစ်ဆေးပြီး Redeploy လုပ်ပေးပါ။'
      );
    }
    throw new Error(`API တောင်းဆိုမှု မအောင်မြင်ပါ (${response.status})။`);
  }

  if (!parsed) {
    throw new Error('Server မှ တုံ့ပြန်ချက် format မှားယွင်းနေပါသည်။ ခေတ္တစောင့်ပြီး ထပ်မံကြိုးစားကြည့်ပါ။');
  }

  return parsed;
}
