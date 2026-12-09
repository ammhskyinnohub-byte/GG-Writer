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
import {
  FIELD_LIMITS,
  type BrandProfileInput,
  type BrandSource,
  type BrandSourceInput,
  type BrandSourceType,
  type ExtractedSourceResult,
} from '../types/studio';

interface BrandSourcesPanelProps {
  sources: BrandSource[];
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
  }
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
  sources,
  isSignedIn,
  hasSavedBrandId,
  onAddSource,
  onUpdateSource,
  onDeleteSource,
  onApplySuggestedFields,
}: BrandSourcesPanelProps) {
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

        if (!isPdf && !isPng && !isJpeg) {
          throw new Error(
            `"${file.name}" ဖိုင်အမျိုးအစားကို မပံ့ပိုးပါ။ PDF, PNG, သို့မဟုတ် JPEG ဖိုင်သာ ရွေးချယ်ပါ။`
          );
        }

        if (file.size > FIELD_LIMITS.maxUploadBytes) {
          throw new Error(`"${file.name}" သည် 10MB ထက်ကျော်လွန်နေပါသည်။ 10MB အောက်ဖိုင်သာ တင်သွင်းပါ။`);
        }

        const sourceType: BrandSourceType = isPdf ? 'pdf' : 'image';
        const mimeType = isPdf ? 'application/pdf' : isPng ? 'image/png' : 'image/jpeg';

        setProcessingLabel(`"${file.name}" မှ Brand Data များကို ဖတ်ရှုထုတ်ယူနေသည်...`);
        const base64Data = await readFileAsBase64(file);

        const res = await fetch('/api/brand/extract-source', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sourceType,
            fileName: file.name,
            mimeType,
            base64Data,
          }),
        });

        const data = (await res.json()) as ExtractedSourceResult & { error?: string };
        if (!res.ok) {
          throw new Error(data.error || `"${file.name}" ဖတ်ရှုမှု မအောင်မြင်ပါ။`);
        }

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
          data.suggestedFields
        );

        if (data.suggestedFields) {
          setLastSuggestedFields(data.suggestedFields);
        }
        addedCount += 1;
      }

      setPanelFeedback({
        type: 'success',
        text:
          isSignedIn && hasSavedBrandId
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
      detectedType === 'google_doc'
        ? 'Google Doc မှ Brand Data များကို ဖတ်ရှုနေသည်...'
        : 'Website Link မှ Brand Data များကို ဖတ်ရှုနေသည်...'
    );

    try {
      const res = await fetch('/api/brand/extract-source', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sourceType: detectedType,
          url: trimmed,
        }),
      });

      const data = (await res.json()) as ExtractedSourceResult & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Link မှ အချက်အလက် ထုတ်ယူ၍ မရပါ။');
      }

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
        data.suggestedFields
      );

      if (data.suggestedFields) {
        setLastSuggestedFields(data.suggestedFields);
      }

      setUrlInput('');
      setPanelFeedback({
        type: 'success',
        text:
          isSignedIn && hasSavedBrandId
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

  const startEditingSource = (src: BrandSource) => {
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
    <div className="bg-white border border-zinc-200 rounded-xl p-6 sm:p-8 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-zinc-200">
        <div>
          <h3 className="text-base font-semibold text-zinc-900">
            ဖိုင်များနှင့် Link များမှ Brand Data ထည့်သွင်းသိမ်းဆည်းရန်
          </h3>
          <p className="text-xs text-zinc-500 mt-1 leading-relaxed">
            PDF, PNG, JPEG ပုံများ (Product Catalog, Menu, Flyer) သို့မဟုတ် Google Doc Link နှင့် Website
            Link များကို ထည့်ပေးလိုက်ရုံဖြင့် အချက်အလက်များကို AI မှ ဖတ်ရှုစုစည်းပြီး Firebase ထဲတွင်
            သိမ်းဆည်းပေးပါမည်။
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-zinc-100 rounded-lg border border-zinc-200 shrink-0">
          <button
            type="button"
            onClick={() => setInputMode('file')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              inputMode === 'file' ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-600'
            }`}
          >
            PDF / PNG / JPEG
          </button>
          <button
            type="button"
            onClick={() => setInputMode('link')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              inputMode === 'link' ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-600'
            }`}
          >
            Google Doc / Website Link
          </button>
        </div>
      </div>

      {panelFeedback && (
        <div
          role="status"
          className={`p-3.5 rounded-lg border text-xs leading-relaxed flex flex-wrap items-center justify-between gap-3 ${
            panelFeedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-900'
          }`}
        >
          <span>{panelFeedback.text}</span>
          {lastSuggestedFields && (
            <button
              type="button"
              onClick={() => {
                onApplySuggestedFields(lastSuggestedFields);
                setLastSuggestedFields(null);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-950 bg-white border border-emerald-300 rounded-md hover:bg-emerald-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowDownToLine className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Brand ဖောင်အကွက်များထဲ ထပ်ဖြည့်မည်</span>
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
          className={`border border-dashed rounded-xl p-6 text-center transition-colors ${
            isDragging
              ? 'border-[#C83E2B] bg-[#C83E2B]/[0.04]'
              : 'border-zinc-300 bg-[#FAF9F6] hover:border-zinc-400'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
            multiple
            onChange={handleFileInputChange}
            className="hidden"
          />

          <div className="flex flex-col items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-white border border-zinc-200 flex items-center justify-center text-zinc-700">
              <Upload className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-medium text-zinc-900">
                {isProcessing
                  ? processingLabel
                  : 'PDF, PNG သို့မဟုတ် JPEG ဖိုင်များကို ဤနေရာသို့ ဆွဲထည့်ပါ (သို့) ရွေးချယ်ပါ'}
              </p>
              <p className="text-xs text-zinc-500 mt-1">
                တစ်ဖိုင်လျှင် 10MB အထိ · Catalog, Menu, Poster, Brochure များ တင်သွင်းနိုင်သည်
              </p>
            </div>
            <button
              type="button"
              disabled={isProcessing}
              onClick={() => fileInputRef.current?.click()}
              className="px-4 py-2 text-xs font-medium text-white bg-zinc-900 rounded-lg hover:bg-zinc-800 transition-colors cursor-pointer disabled:opacity-50"
            >
              {isProcessing ? 'ဖတ်ရှုနေသည်...' : 'ဖိုင်ရွေးချယ်မည်'}
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3 bg-[#FAF9F6] border border-zinc-200 rounded-xl p-5">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setLinkType('website')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                linkType === 'website'
                  ? 'bg-zinc-900 text-white border-zinc-900'
                  : 'bg-white text-zinc-700 border-zinc-300'
              }`}
            >
              <Globe className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Website Link</span>
            </button>
            <button
              type="button"
              onClick={() => setLinkType('google_doc')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                linkType === 'google_doc'
                  ? 'bg-zinc-900 text-white border-zinc-900'
                  : 'bg-white text-zinc-700 border-zinc-300'
              }`}
            >
              <FileText className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Google Doc Link</span>
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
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
                  ? 'https://docs.google.com/document/d/... (Anyone with link ဖွင့်ထားပါ)'
                  : 'https://yourbrandwebsite.com/about'
              }
              className="flex-1 px-3.5 py-2.5 text-sm bg-white border border-zinc-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C83E2B]/30 focus:border-[#C83E2B]"
            />
            <button
              type="button"
              disabled={isProcessing}
              onClick={() => void handleExtractLink()}
              className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 text-xs font-medium text-white bg-[#C83E2B] rounded-lg hover:bg-[#B23322] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isProcessing ? 'ဖတ်ရှုနေသည်...' : 'Link မှ Data ယူမည်'}</span>
            </button>
          </div>
          <p className="text-[11px] text-zinc-500">
            Google Doc Link အသုံးပြုပါက Share settings တွင် &ldquo;Anyone with the link can view&rdquo;
            ထားရှိပေးပါ။
          </p>
        </div>
      )}

      {/* Attached Sources List */}
      <div className="space-y-3 pt-2">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-semibold text-zinc-800">
            သိမ်းဆည်းထားသော ဖိုင်နှင့် Link များ ({sources.length})
          </h4>
        </div>

        {sources.length === 0 ? (
          <p className="text-xs text-zinc-500 py-3 border-t border-zinc-100">
            PDF, PNG, JPEG, Google Doc သို့မဟုတ် Website Link များ ထပ်ထည့်ထားခြင်း မရှိသေးပါ။
          </p>
        ) : (
          <div className="divide-y divide-zinc-200 border border-zinc-200 rounded-xl overflow-hidden">
            {sources.map((src) => {
              const isExpanded = expandedSourceId === src.id;
              const isEditing = editingSourceId === src.id;
              const isPendingLocal = src.id.startsWith('local_src_');

              return (
                <div key={src.id} className="p-4 bg-white">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <div className="w-8 h-8 rounded-lg bg-[#FAF9F6] border border-zinc-200 flex items-center justify-center text-zinc-700 shrink-0 mt-0.5">
                        {src.sourceType === 'image' ? (
                          <ImageIcon className="w-4 h-4" aria-hidden="true" />
                        ) : src.sourceType === 'website' ? (
                          <Globe className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <FileText className="w-4 h-4" aria-hidden="true" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-zinc-900 truncate">{src.title}</p>
                        <p className="text-xs text-zinc-500 mt-0.5 tabular-nums">
                          {getSourceTypeLabel(src.sourceType)}
                          {src.fileName ? ` · ${src.fileName}` : ''}
                          {src.fileSizeBytes > 0 ? ` · ${formatBytes(src.fileSizeBytes)}` : ''}
                          {' · '}
                          {src.extractedContent.length} chars
                          {' · '}
                          {isPendingLocal ? 'Pending Save' : 'Saved in Firebase'}
                        </p>
                        {src.summary && (
                          <p className="text-xs text-zinc-600 mt-2 leading-relaxed">{src.summary}</p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {src.sourceUrl && (
                        <a
                          href={src.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-zinc-700 border border-zinc-200 rounded-lg hover:bg-zinc-50 transition-colors"
                        >
                          <span>Link ဖွင့်ရန်</span>
                          <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => setExpandedSourceId(isExpanded ? null : src.id)}
                        className="px-2.5 py-1.5 text-xs font-medium text-zinc-700 border border-zinc-200 rounded-lg hover:bg-zinc-50 transition-colors cursor-pointer"
                      >
                        {isExpanded ? 'ပိတ်မည်' : 'အချက်အလက်ကြည့်မည်'}
                      </button>
                      <button
                        type="button"
                        onClick={() => startEditingSource(src)}
                        aria-label="Edit source"
                        className="p-1.5 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 rounded-lg transition-colors cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void onDeleteSource(src.id)}
                        aria-label="Delete source"
                        className="p-1.5 text-zinc-400 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="mt-4 pt-4 border-t border-zinc-100">
                      {isEditing ? (
                        <div className="space-y-3">
                          <div>
                            <label className="block text-xs font-medium text-zinc-700 mb-1">
                              ခေါင်းစဉ် (Title)
                            </label>
                            <input
                              type="text"
                              maxLength={FIELD_LIMITS.sourceTitle}
                              value={editDraft.title}
                              onChange={(e) => setEditDraft({ ...editDraft, title: e.target.value })}
                              className="w-full px-3 py-2 text-xs bg-[#FAF9F6] border border-zinc-300 rounded-lg"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-medium text-zinc-700 mb-1">
                              အကျဉ်းချုပ် (Summary)
                            </label>
                            <input
                              type="text"
                              maxLength={FIELD_LIMITS.sourceSummary}
                              value={editDraft.summary}
                              onChange={(e) => setEditDraft({ ...editDraft, summary: e.target.value })}
                              className="w-full px-3 py-2 text-xs bg-[#FAF9F6] border border-zinc-300 rounded-lg"
                            />
                          </div>
                          <div>
                            <div className="flex items-center justify-between mb-1">
                              <label className="text-xs font-medium text-zinc-700">
                                ထုတ်ယူထားသော Brand Data စာသားများ
                              </label>
                              <span className="text-[11px] font-mono tabular-nums text-zinc-400">
                                {editDraft.extractedContent.length}/{FIELD_LIMITS.extractedContent}
                              </span>
                            </div>
                            <textarea
                              rows={6}
                              maxLength={FIELD_LIMITS.extractedContent}
                              value={editDraft.extractedContent}
                              onChange={(e) =>
                                setEditDraft({ ...editDraft, extractedContent: e.target.value })
                              }
                              className="w-full px-3 py-2 text-xs bg-[#FAF9F6] border border-zinc-300 rounded-lg leading-relaxed"
                            />
                          </div>
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingSourceId(null)}
                              className="px-3 py-1.5 text-xs font-medium text-zinc-600 hover:text-zinc-900 cursor-pointer"
                            >
                              မလုပ်တော့ပါ
                            </button>
                            <button
                              type="button"
                              disabled={isUpdatingSource}
                              onClick={() => void handleSaveSourceEdit(src.id)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-zinc-900 rounded-lg hover:bg-zinc-800 cursor-pointer disabled:opacity-50"
                            >
                              <Check className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>{isUpdatingSource ? 'သိမ်းနေသည်...' : 'သိမ်းဆည်းမည်'}</span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="text-xs text-zinc-700 whitespace-pre-line leading-relaxed bg-[#FAF9F6] border border-zinc-200 rounded-lg p-4 max-h-72 overflow-y-auto">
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
    </div>
  );
}
