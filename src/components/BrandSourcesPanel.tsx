import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import {
  ArrowDownToLine,
  Check,
  Edit3,
  ExternalLink,
  FileText,
  Globe,
  Image as ImageIcon,
  Link2,
  Trash2,
  Upload,
} from 'lucide-react';
import { postApiJson } from '../lib/api';
import {
  FIELD_LIMITS,
  type BrandProfileInput,
  type BrandSource,
  type BrandSourceInput,
  type BrandSourceType,
  type ExtractedSourceResult,
} from '../types/studio';

type SourcePanelItem = BrandSourceInput & { id: string };

interface BrandSourcesPanelProps {
  mode?: 'brand' | 'style';
  sources: SourcePanelItem[];
  isSignedIn: boolean;
  hasSavedBrandId: boolean;
  onAddSource: (
    input: BrandSourceInput,
    suggestedFields?: Partial<BrandProfileInput>
  ) => Promise<void>;
  onUpdateSource: (
    sourceId: string,
    updates: { title: string; summary: string; extractedContent: string }
  ) => Promise<void>;
  onDeleteSource: (sourceId: string) => Promise<void>;
  onApplySuggestedFields: (fields: Partial<BrandProfileInput>) => void;
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getSourceTypeLabel(type: BrandSourceType): string {
  switch (type) {
    case 'pdf':
      return 'PDF Document';
    case 'image':
      return 'Image (PNG / JPEG)';
    case 'google_doc':
      return 'Google Doc Link';
    case 'website':
      return 'Website Link';
    case 'text':
      return 'Text / Markdown File';
  }
}

function splitTextChunks(rawText: string, maxChunkSize = 14000, maxChunks = 8): string[] {
  const clean = rawText.trim();
  if (!clean) return [];
  if (clean.length <= maxChunkSize) return [clean];

  const chunks: string[] = [];
  let cursor = 0;
  while (cursor < clean.length && chunks.length < maxChunks) {
    let end = Math.min(clean.length, cursor + maxChunkSize);
    if (end < clean.length) {
      const lastBreak = clean.lastIndexOf('\n', end);
      if (lastBreak > cursor + maxChunkSize * 0.6) {
        end = lastBreak;
      }
    }
    const part = clean.slice(cursor, end).trim();
    if (part) chunks.push(part);
    cursor = end;
  }
  return chunks;
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      if (!base64) {
        reject(new Error('ဖိုင်ကို ဖတ်ရှု၍ မရပါ။'));
        return;
      }
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('ဖိုင်ဖတ်ရှုရာတွင် အမှားဖြစ်ပေါ်နေပါသည်။'));
    reader.readAsDataURL(file);
  });
}

export function BrandSourcesPanel({
  mode = 'brand',
  sources,
  isSignedIn,
  hasSavedBrandId,
  onAddSource,
  onUpdateSource,
  onDeleteSource,
  onApplySuggestedFields,
}: BrandSourcesPanelProps) {
  const isStyleMode = mode === 'style';
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [inputMode, setInputMode] = useState<'file' | 'link'>('file');
  const [linkType, setLinkType] = useState<'website' | 'google_doc'>('website');
  const [urlInput, setUrlInput] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingLabel, setProcessingLabel] = useState('');
  const [panelFeedback, setPanelFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [lastSuggestedFields, setLastSuggestedFields] = useState<Partial<BrandProfileInput> | null>(
    null
  );

  const [expandedSourceId, setExpandedSourceId] = useState<string | null>(null);
  const [editingSourceId, setEditingSourceId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState({ title: '', summary: '', extractedContent: '' });
  const [isUpdatingSource, setIsUpdatingSource] = useState(false);

  const processFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setPanelFeedback(null);
    setLastSuggestedFields(null);

    const files = Array.from(fileList);
    setIsProcessing(true);

    try {
      let addedCount = 0;
      for (const file of files) {
        const lowerName = file.name.toLowerCase();
        const isPdf = file.type === 'application/pdf' || lowerName.endsWith('.pdf');
        const isPng = file.type === 'image/png' || lowerName.endsWith('.png');
        const isJpeg =
          file.type === 'image/jpeg' ||
          file.type === 'image/jpg' ||
          lowerName.endsWith('.jpg') ||
          lowerName.endsWith('.jpeg');
        const isText =
          file.type === 'text/plain' ||
          file.type === 'text/markdown' ||
          lowerName.endsWith('.txt') ||
          lowerName.endsWith('.md');

        if (!isPdf && !isPng && !isJpeg && !isText) {
          throw new Error(
            `"${file.name}" ဖိုင်အမျိုးအစားကို မပံ့ပိုးပါ။ PDF, Text (.txt/.md), PNG, သို့မဟုတ် JPEG ဖိုင်သာ ရွေးချယ်ပါ။`
          );
        }

        if (file.size > FIELD_LIMITS.maxUploadBytes) {
          throw new Error(`"${file.name}" သည် 10MB ထက်ကျော်လွန်နေပါသည်။ 10MB အောက်ဖိုင်သာ တင်သွင်းပါ။`);
        }

        if (isText) {
          setProcessingLabel(
            isStyleMode
              ? `"${file.name}" မှ Writing Sample စာသားများကို ဖတ်ရှုနေသည်...`
              : `"${file.name}" မှ စာသားအချက်အလက်များကို ဖတ်ရှုနေသည်...`
          );
          const rawText = await file.text();
          const chunks = splitTextChunks(rawText);
          if (chunks.length === 0) {
            throw new Error(`"${file.name}" ဖိုင်ထဲတွင် စာသားမပါရှိပါ။`);
          }
          const mimeType = lowerName.endsWith('.md') ? 'text/markdown' : 'text/plain';
          for (let i = 0; i < chunks.length; i++) {
            const partSuffix = chunks.length > 1 ? ` (Part ${i + 1}/${chunks.length})` : '';
            await onAddSource({
              sourceType: 'text',
              title: `${file.name}${partSuffix}`.slice(0, FIELD_LIMITS.sourceTitle),
              sourceUrl: '',
              fileName: file.name,
              mimeType,
              fileSizeBytes: file.size,
              summary: isStyleMode
                ? 'စာရေးသူ၏ နမူနာစာသားဖိုင်မှ တိုက်ရိုက်ထည့်သွင်းထားပါသည်။'
                : 'Text ဖိုင်မှ အချက်အလက်များကို တိုက်ရိုက်ထည့်သွင်းထားပါသည်။',
              extractedContent: chunks[i],
            });
            addedCount += 1;
          }
          continue;
        }

        const sourceType: BrandSourceType = isPdf ? 'pdf' : 'image';
        const mimeType = isPdf ? 'application/pdf' : isPng ? 'image/png' : 'image/jpeg';

        setProcessingLabel(
          isStyleMode
            ? `"${file.name}" မှ Writing Sample စာသားများကို ဖတ်ရှုထုတ်ယူနေသည်...`
            : `"${file.name}" မှ Brand Data များကို ဖတ်ရှုထုတ်ယူနေသည်...`
        );
        const base64Data = await readFileAsBase64(file);

        const data = await postApiJson<ExtractedSourceResult>('/api/brand/extract-source', {
          sourceType,
          extractionMode: mode,
          fileName: file.name,
          mimeType,
          base64Data,
        });

        await onAddSource(
          {
            sourceType,
            title: data.title || file.name,
            sourceUrl: '',
            fileName: file.name,
            mimeType,
            fileSizeBytes: file.size,
            summary: data.summary || '',
            extractedContent: data.extractedContent,
          },
          isStyleMode ? undefined : data.suggestedFields
        );

        if (!isStyleMode && data.suggestedFields) {
          setLastSuggestedFields(data.suggestedFields);
        }
        addedCount += 1;
      }

      setPanelFeedback({
        type: 'success',
        text: isStyleMode
          ? isSignedIn && hasSavedBrandId
            ? `နမူနာစာဖိုင် ${addedCount} ခုမှ Writing Style များကို ထုတ်ယူပြီး Firebase ထဲသို့ သိမ်းဆည်းပြီးပါပြီ။`
            : `နမူနာစာဖိုင် ${addedCount} ခုမှ Writing Style များကို ထုတ်ယူပြီးပါပြီ။ "Writing Style သိမ်းဆည်းမည်" ကို နှိပ်ပါက Firebase ထဲသို့ တစ်ပါတည်း သိမ်းပေးပါမည်။`
          : isSignedIn && hasSavedBrandId
            ? `ဖိုင် ${addedCount} ခုမှ Brand အချက်အလက်များကို ထုတ်ယူပြီး Firebase ထဲသို့ သိမ်းဆည်းပြီးပါပြီ။`
            : `ဖိုင် ${addedCount} ခုမှ Brand အချက်အလက်များကို ထုတ်ယူပြီးပါပြီ။ Brand Data သိမ်းဆည်းမည် ကို နှိပ်ပါက Firebase ထဲသို့ တစ်ပါတည်း သိမ်းပေးပါမည်။`,
      });
    } catch (err) {
      setPanelFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'ဖိုင်တင်သွင်းမှု မအောင်မြင်ပါ။',
      });
    } finally {
      setIsProcessing(false);
      setProcessingLabel('');
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleExtractLink = async () => {
    const trimmed = urlInput.trim();
    if (!trimmed) {
      setPanelFeedback({ type: 'error', text: 'Google Doc Link သို့မဟုတ် Website Link ထည့်သွင်းပေးပါ။' });
      return;
    }

    const detectedType: BrandSourceType = trimmed.includes('docs.google.com/document')
      ? 'google_doc'
      : linkType;

    setPanelFeedback(null);
    setLastSuggestedFields(null);
    setIsProcessing(true);
    setProcessingLabel(
      isStyleMode
        ? detectedType === 'google_doc'
          ? 'Google Doc မှ Writing Sample စာသားများကို ဖတ်ရှုနေသည်...'
          : 'Website Link မှ Writing Sample စာသားများကို ဖတ်ရှုနေသည်...'
        : detectedType === 'google_doc'
          ? 'Google Doc မှ Brand Data များကို ဖတ်ရှုနေသည်...'
          : 'Website Link မှ Brand Data များကို ဖတ်ရှုနေသည်...'
    );

    try {
      const data = await postApiJson<ExtractedSourceResult>('/api/brand/extract-source', {
        sourceType: detectedType,
        extractionMode: mode,
        url: trimmed,
      });

      await onAddSource(
        {
          sourceType: detectedType,
          title: data.title || trimmed,
          sourceUrl: trimmed,
          fileName: '',
          mimeType: '',
          fileSizeBytes: 0,
          summary: data.summary || '',
          extractedContent: data.extractedContent,
        },
        isStyleMode ? undefined : data.suggestedFields
      );

      if (!isStyleMode && data.suggestedFields) {
        setLastSuggestedFields(data.suggestedFields);
      }

      setUrlInput('');
      setPanelFeedback({
        type: 'success',
        text: isStyleMode
          ? isSignedIn && hasSavedBrandId
            ? 'Link မှ Writing Sample များကို ဖတ်ရှုပြီး Firebase ထဲသို့ သိမ်းဆည်းပြီးပါပြီ။'
            : 'Link မှ Writing Sample များကို ဖတ်ရှုပြီးပါပြီ။ "Writing Style သိမ်းဆည်းမည်" ကို နှိပ်ပါက Firebase ထဲသို့ သိမ်းပေးပါမည်။'
          : isSignedIn && hasSavedBrandId
            ? 'Link မှ Brand Data များကို ဖတ်ရှုပြီး Firebase ထဲသို့ သိမ်းဆည်းပြီးပါပြီ။'
            : 'Link မှ Brand Data များကို ဖတ်ရှုပြီးပါပြီ။ Brand Data သိမ်းဆည်းမည် ကို နှိပ်ပါက Firebase ထဲသို့ သိမ်းပေးပါမည်။',
      });
    } catch (err) {
      setPanelFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Link ဖတ်ရှုမှု မအောင်မြင်ပါ။',
      });
    } finally {
      setIsProcessing(false);
      setProcessingLabel('');
    }
  };

  const handleFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    void processFiles(e.target.files);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    void processFiles(e.dataTransfer.files);
  };

  const startEditingSource = (src: SourcePanelItem) => {
    setEditingSourceId(src.id);
    setExpandedSourceId(src.id);
    setEditDraft({
      title: src.title,
      summary: src.summary,
      extractedContent: src.extractedContent,
    });
  };

  const handleSaveSourceEdit = async (sourceId: string) => {
    setIsUpdatingSource(true);
    try {
      await onUpdateSource(sourceId, editDraft);
      setEditingSourceId(null);
      setPanelFeedback({ type: 'success', text: 'Source အချက်အလက်ကို Update သိမ်းဆည်းပြီးပါပြီ။' });
    } catch (err) {
      setPanelFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Source Update မအောင်မြင်ပါ။',
      });
    } finally {
      setIsUpdatingSource(false);
    }
  };

  return (
    <div className="bg-white dark:bg-[#141322] border border-zinc-200/90 dark:border-white/[0.09] rounded-2xl p-5 sm:p-7 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:shadow-[0_18px_45px_-18px_rgba(0,0,0,0.65)] space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-zinc-200/80 dark:border-white/[0.08]">
        <div className="flex items-center gap-2">
          <Upload className="w-4 h-4 text-[#E2342D] shrink-0" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-zinc-950 dark:text-white">
            {isStyleMode ? 'Writing Sample ဖိုင်နှင့် Link များ' : 'ဖိုင်နှင့် Link များ'} ({sources.length})
          </h3>
        </div>

        <div className="grid grid-cols-2 sm:inline-flex items-center gap-1 p-1 bg-zinc-100 dark:bg-[#0D0C18] rounded-xl border border-zinc-200/90 dark:border-white/[0.1] shrink-0 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setInputMode('file')}
            className={`inline-flex items-center justify-center gap-1.5 min-h-[38px] sm:min-h-[32px] px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              inputMode === 'file'
                ? 'bg-white dark:bg-[#232138] text-zinc-950 dark:text-white shadow-sm'
                : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            <span>PDF / Text / ပုံ</span>
          </button>
          <button
            type="button"
            onClick={() => setInputMode('link')}
            className={`inline-flex items-center justify-center gap-1.5 min-h-[38px] sm:min-h-[32px] px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              inputMode === 'link'
                ? 'bg-white dark:bg-[#232138] text-zinc-950 dark:text-white shadow-sm'
                : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Doc / Web</span>
          </button>
        </div>
      </div>

      {panelFeedback && (
        <div
          role="status"
          className={`p-3.5 rounded-xl border text-xs leading-relaxed flex flex-wrap items-center justify-between gap-3 ${
            panelFeedback.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-500/30 text-emerald-900 dark:text-emerald-200'
              : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-500/30 text-red-900 dark:text-red-200'
          }`}
        >
          <span>{panelFeedback.text}</span>
          {!isStyleMode && lastSuggestedFields && (
            <button
              type="button"
              onClick={() => {
                onApplySuggestedFields(lastSuggestedFields);
                setLastSuggestedFields(null);
              }}
              className="inline-flex items-center gap-1.5 px-3 min-h-[36px] text-xs font-medium text-emerald-950 dark:text-emerald-100 bg-white dark:bg-[#0D0C18] border border-emerald-300 dark:border-emerald-500/40 rounded-lg hover:bg-emerald-100 dark:hover:bg-emerald-900/40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowDownToLine className="w-3.5 h-3.5" aria-hidden="true" />
              <span>ဖောင်ထဲဖြည့်မည်</span>
            </button>
          )}
        </div>
      )}

      {inputMode === 'file' ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`border border-dashed rounded-2xl p-5 text-center transition-colors ${
            isDragging
              ? 'border-[#E2342D] bg-[#E2342D]/[0.06]'
              : 'border-zinc-300 dark:border-white/[0.14] bg-[#F8F7F5] dark:bg-[#0D0C18] hover:border-zinc-400 dark:hover:border-white/30'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.txt,.md,.png,.jpg,.jpeg,application/pdf,text/plain,text/markdown,image/png,image/jpeg"
            multiple
            onChange={handleFileInputChange}
            className="hidden"
          />

          <div className="flex flex-col items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-white dark:bg-[#19182B] border border-zinc-200 dark:border-white/[0.1] flex items-center justify-center text-zinc-700 dark:text-zinc-200">
              <Upload className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs sm:text-sm font-medium text-zinc-900 dark:text-zinc-200">
                {isProcessing
                  ? processingLabel
                  : 'PDF, Text (.txt, .md), PNG, JPEG (ဖိုင်များစွာ တစ်ပြိုင်နက် ရွေးနိုင်သည် · Max 10MB)'}
              </p>
            </div>
            <button
              type="button"
              disabled={isProcessing}
              onClick={() => fileInputRef.current?.click()}
              className="w-full sm:w-auto px-5 min-h-[42px] sm:min-h-[36px] text-xs font-semibold text-white bg-gradient-to-r from-[#FF564F] to-[#C8231C] rounded-xl hover:brightness-110 transition-all cursor-pointer disabled:opacity-50"
            >
              {isProcessing ? 'ဖတ်ရှုနေ...' : 'ဖိုင်ရွေးမည်'}
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3 bg-[#F8F7F5] dark:bg-[#0D0C18] border border-zinc-200/80 dark:border-white/[0.08] rounded-2xl p-4">
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setLinkType('website')}
              className={`inline-flex items-center justify-center gap-1.5 px-3 min-h-[40px] sm:min-h-[34px] text-xs font-medium rounded-xl border transition-colors cursor-pointer ${
                linkType === 'website'
                  ? 'bg-[#E2342D]/15 text-zinc-950 dark:text-white border-[#E2342D]'
                  : 'bg-white dark:bg-[#141322] text-zinc-700 dark:text-zinc-300 border-zinc-300 dark:border-white/[0.1]'
              }`}
            >
              <Globe className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Website</span>
            </button>
            <button
              type="button"
              onClick={() => setLinkType('google_doc')}
              className={`inline-flex items-center justify-center gap-1.5 px-3 min-h-[40px] sm:min-h-[34px] text-xs font-medium rounded-xl border transition-colors cursor-pointer ${
                linkType === 'google_doc'
                  ? 'bg-[#E2342D]/15 text-zinc-950 dark:text-white border-[#E2342D]'
                  : 'bg-white dark:bg-[#141322] text-zinc-700 dark:text-zinc-300 border-zinc-300 dark:border-white/[0.1]'
              }`}
            >
              <FileText className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Google Doc</span>
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void handleExtractLink();
                }
              }}
              placeholder={
                linkType === 'google_doc'
                  ? 'https://docs.google.com/document/d/...'
                  : 'https://yourwebsite.com'
              }
              className="flex-1 min-h-[44px] px-3.5 py-2 text-base sm:text-sm bg-white dark:bg-[#141322] text-zinc-950 dark:text-white placeholder:text-zinc-400 dark:placeholder:text-zinc-500 border border-zinc-300 dark:border-white/[0.12] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#E2342D]/30 focus:border-[#E2342D]"
            />
            <button
              type="button"
              disabled={isProcessing}
              onClick={() => void handleExtractLink()}
              className="inline-flex items-center justify-center gap-1.5 px-5 min-h-[44px] text-xs font-semibold text-white bg-gradient-to-r from-[#FF564F] to-[#C8231C] rounded-xl hover:brightness-110 transition-all whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isProcessing ? 'ဖတ်ရှုနေ...' : 'Data ယူမည်'}</span>
            </button>
          </div>
          {linkType === 'google_doc' && (
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              Share → Anyone with the link ဖွင့်ထားပါ
            </p>
          )}
        </div>
      )}

      {/* Attached Sources List */}
      {sources.length > 0 && (
        <div className="divide-y divide-zinc-200/80 dark:divide-white/[0.08] border border-zinc-200/90 dark:border-white/[0.09] rounded-2xl overflow-hidden">
          {sources.map((src) => {
            const isExpanded = expandedSourceId === src.id;
            const isEditing = editingSourceId === src.id;
            const isPendingLocal =
              src.id.startsWith('local_src_') || src.id.startsWith('local_wsrc_');

            return (
              <div key={src.id} className="p-3.5 sm:p-4 bg-white dark:bg-[#141322]">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="w-9 h-9 rounded-xl bg-[#F8F7F5] dark:bg-[#0D0C18] border border-zinc-200 dark:border-white/[0.1] flex items-center justify-center text-zinc-700 dark:text-zinc-200 shrink-0">
                      {src.sourceType === 'image' ? (
                        <ImageIcon className="w-4 h-4" aria-hidden="true" />
                      ) : src.sourceType === 'website' ? (
                        <Globe className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <FileText className="w-4 h-4" aria-hidden="true" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-zinc-950 dark:text-white truncate">
                        {src.title}
                      </p>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums truncate">
                        {getSourceTypeLabel(src.sourceType)}
                        {src.fileSizeBytes > 0 ? ` · ${formatBytes(src.fileSizeBytes)}` : ''}
                        {' · '}
                        {src.extractedContent.length} chars
                        {isPendingLocal ? ' · Pending' : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {src.sourceUrl && (
                      <a
                        href={src.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label="Open link"
                        className="min-w-[36px] min-h-[36px] flex items-center justify-center text-zinc-600 dark:text-zinc-300 border border-zinc-200 dark:border-white/[0.1] rounded-lg hover:bg-zinc-50 dark:hover:bg-white/[0.06] transition-colors"
                      >
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => setExpandedSourceId(isExpanded ? null : src.id)}
                      className="px-3 min-h-[36px] text-xs font-medium text-zinc-700 dark:text-zinc-200 border border-zinc-200 dark:border-white/[0.1] rounded-lg hover:bg-zinc-50 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
                    >
                      {isExpanded ? 'ပိတ်' : 'ကြည့်'}
                    </button>
                    <button
                      type="button"
                      onClick={() => startEditingSource(src)}
                      aria-label="Edit source"
                      className="min-w-[36px] min-h-[36px] flex items-center justify-center text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/[0.08] rounded-lg transition-colors cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void onDeleteSource(src.id)}
                      aria-label="Delete source"
                      className="min-w-[36px] min-h-[36px] flex items-center justify-center text-zinc-400 hover:text-red-700 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-lg transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="mt-3 pt-3 border-t border-zinc-100 dark:border-white/[0.07]">
                    {isEditing ? (
                      <div className="space-y-3">
                        <input
                          type="text"
                          maxLength={FIELD_LIMITS.sourceTitle}
                          value={editDraft.title}
                          onChange={(e) => setEditDraft({ ...editDraft, title: e.target.value })}
                          placeholder="Title"
                          className="w-full min-h-[42px] px-3 py-2 text-base sm:text-xs bg-[#F8F7F5] dark:bg-[#0D0C18] text-zinc-950 dark:text-white border border-zinc-300 dark:border-white/[0.12] rounded-xl"
                        />
                        <textarea
                          rows={5}
                          maxLength={FIELD_LIMITS.extractedContent}
                          value={editDraft.extractedContent}
                          onChange={(e) =>
                            setEditDraft({ ...editDraft, extractedContent: e.target.value })
                          }
                          className="w-full px-3 py-2 text-base sm:text-xs bg-[#F8F7F5] dark:bg-[#0D0C18] text-zinc-950 dark:text-white border border-zinc-300 dark:border-white/[0.12] rounded-xl leading-relaxed"
                        />
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingSourceId(null)}
                            className="px-3 min-h-[36px] text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
                          >
                            ပယ်ဖျက်
                          </button>
                          <button
                            type="button"
                            disabled={isUpdatingSource}
                            onClick={() => void handleSaveSourceEdit(src.id)}
                            className="inline-flex items-center gap-1.5 px-4 min-h-[36px] text-xs font-semibold text-white bg-gradient-to-r from-[#FF564F] to-[#C8231C] rounded-xl hover:brightness-110 cursor-pointer disabled:opacity-50"
                          >
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{isUpdatingSource ? '...' : 'သိမ်းမည်'}</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="text-xs text-zinc-700 dark:text-zinc-300 whitespace-pre-line leading-relaxed bg-[#F8F7F5] dark:bg-[#0D0C18] border border-zinc-200/80 dark:border-white/[0.08] rounded-xl p-3.5 max-h-64 overflow-y-auto">
                        {src.extractedContent}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
