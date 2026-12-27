import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  Loader2,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import { Header, type ActiveTab } from './components/Header';
import { DiagnosisForm, type FormState } from './components/DiagnosisForm';
import { AnalysisReportView } from './components/AnalysisReportView';
import { DiseaseGuide } from './components/DiseaseGuide';
import { HowItWorks } from './components/HowItWorks';
import { AnalysisHistory } from './components/AnalysisHistory';
import type {
  AnalysisApiResponse,
  AnalysisMeta,
  AnalysisReport,
  ApiErrorResponse,
  PlantType,
  SavedAnalysis,
} from './types';

const MAX_FILE_BYTES = 8 * 1024 * 1024;
const ACCEPTED_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png']);
const OPTIMIZE_MAX_EDGE = 1024;
const OPTIMIZE_SKIP_BYTES = 180 * 1024;
const OPTIMIZE_JPEG_QUALITY = 0.78;

const INITIAL_FORM: FormState = {
  bitkiTuru: 'domates',
  bolgeler: ['yaprak'],
  belirtiler: [],
  mevsim: 'Yaz',
  sulama: '2-3 günde bir',
  ortam: 'açık tarla',
  sicaklik: '',
  nem: '',
  yagis: '',
  ekNot: '',
};

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Fotoğraf okunamadı.'));
      }
    };
    reader.onerror = () => reject(new Error('Fotoğraf dosyası işlenirken hata oluştu.'));
    reader.readAsDataURL(file);
  });
}

function estimateDataUrlBytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  return Math.floor((base64.length * 3) / 4);
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Görsel boyutlandırılamadı.'));
    img.src = src;
  });
}

async function optimizeImageForAnalysis(
  file: File,
  fallbackMime: string
): Promise<{ dataUrl: string; mimeType: string; byteSize: number }> {
  const originalDataUrl = await fileToDataUrl(file);
  const originalResult = {
    dataUrl: originalDataUrl,
    mimeType: fallbackMime,
    byteSize: file.size,
  };

  try {
    const img = await loadImageElement(originalDataUrl);
    const width = img.naturalWidth;
    const height = img.naturalHeight;
    if (!width || !height) return originalResult;

    const longestEdge = Math.max(width, height);
    if (longestEdge <= OPTIMIZE_MAX_EDGE && file.size <= OPTIMIZE_SKIP_BYTES) {
      return originalResult;
    }

    const scale = longestEdge > OPTIMIZE_MAX_EDGE ? OPTIMIZE_MAX_EDGE / longestEdge : 1;
    const targetWidth = Math.max(1, Math.round(width * scale));
    const targetHeight = Math.max(1, Math.round(height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return originalResult;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, targetWidth, targetHeight);
    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

    const compressedDataUrl = canvas.toDataURL('image/jpeg', OPTIMIZE_JPEG_QUALITY);
    const compressedBytes = estimateDataUrlBytes(compressedDataUrl);

    if (compressedBytes > 0 && compressedBytes < file.size) {
      return {
        dataUrl: compressedDataUrl,
        mimeType: 'image/jpeg',
        byteSize: compressedBytes,
      };
    }
    return originalResult;
  } catch {
    return originalResult;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('teshis');
  const [form, setForm] = useState<FormState>(INITIAL_FORM);

  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageMimeType, setImageMimeType] = useState<string | null>(null);
  const [imageFileName, setImageFileName] = useState<string | null>(null);
  const [imageFileSize, setImageFileSize] = useState<number | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);

  const [validationError, setValidationError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [apiError, setApiError] = useState<ApiErrorResponse | null>(null);
  const [report, setReport] = useState<AnalysisReport | null>(null);
  const [meta, setMeta] = useState<AnalysisMeta | null>(null);
  const [history, setHistory] = useState<SavedAnalysis[]>(() => {
    try {
      const saved = localStorage.getItem('agroscan-analysis-history-v1');
      return saved ? JSON.parse(saved) as SavedAnalysis[] : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('agroscan-analysis-history-v1', JSON.stringify(history));
    } catch (error) {
      console.warn('[AgroScan] Geçmiş kaydedilemedi:', error);
    }
  }, [history]);

  const formSectionRef = useRef<HTMLDivElement>(null);
  const resultSectionRef = useRef<HTMLDivElement>(null);

  const scrollToRef = (ref: React.RefObject<HTMLDivElement | null>) => {
    requestAnimationFrame(() => {
      ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const handleImageSelect = async (file: File) => {
    setImageError(null);
    setValidationError(null);

    const ext = file.name.toLowerCase().split('.').pop() || '';
    const validExt = ['jpg', 'jpeg', 'png'].includes(ext);
    const mime = file.type.toLowerCase();

    if (!ACCEPTED_TYPES.has(mime) && !validExt) {
      setImageError('Yalnızca JPG, JPEG veya PNG biçiminde fotoğraf yükleyebilirsiniz.');
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      setImageError('Fotoğraf boyutu 8 MB sınırını aşıyor. Lütfen daha küçük bir dosya seçin.');
      return;
    }

    try {
      const processStart = performance.now();
      const resolvedMime =
        mime === 'image/png' || ext === 'png' ? 'image/png' : 'image/jpeg';
      const optimized = await optimizeImageForAnalysis(file, resolvedMime);
      const processMs = performance.now() - processStart;
      console.info(
        `[AgroScan] Görsel hazırlandı: ${file.size}B -> ${optimized.byteSize}B (${optimized.mimeType}) ${(processMs / 1000).toFixed(3)}s`
      );
      setImagePreview(optimized.dataUrl);
      setImageMimeType(optimized.mimeType);
      setImageFileName(file.name);
      setImageFileSize(optimized.byteSize);
    } catch (err) {
      setImageError(
        err instanceof Error ? err.message : 'Fotoğraf yüklenirken beklenmeyen hata oluştu.'
      );
    }
  };

  const handleImageClear = () => {
    setImagePreview(null);
    setImageMimeType(null);
    setImageFileName(null);
    setImageFileSize(null);
    setImageError(null);
  };

  const handleResetAll = () => {
    setForm(INITIAL_FORM);
    handleImageClear();
    setValidationError(null);
    setApiError(null);
    setReport(null);
    setMeta(null);
    setActiveTab('teshis');
    scrollToRef(formSectionRef);
  };

  const handleStartWithPlant = (plant: PlantType) => {
    setForm((prev) => ({ ...prev, bitkiTuru: plant }));
    setReport(null);
    setMeta(null);
    setApiError(null);
    setActiveTab('teshis');
    scrollToRef(formSectionRef);
  };

  const handleOpenHistoryItem = (item: SavedAnalysis) => {
    handleImageClear();
    setValidationError(null);
    setApiError(null);
    setReport(item.report);
    setMeta(item.meta);
    setActiveTab('teshis');
    setTimeout(() => {
      scrollToRef(resultSectionRef);
    }, 60);
  };

  const handleDeleteHistoryItem = (id: string) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
  };

  const handleClearHistory = () => {
    if (window.confirm('Tüm analiz geçmişini silmek istediğinize emin misiniz?')) {
      setHistory([]);
    }
  };

  const handleAnalyze = async () => {
    setValidationError(null);
    setApiError(null);

    if (form.bolgeler.length === 0) {
      setValidationError('Lütfen en az bir sorunlu bitki bölgesi seçin (yaprak, gövde, kök veya meyve).');
      return;
    }

    if (form.belirtiler.length === 0 && !imagePreview) {
      setValidationError(
        'Ön değerlendirme için en az bir gözlenen belirti seçin veya bir bitki fotoğrafı yükleyin.'
      );
      return;
    }

    setIsSubmitting(true);
    setReport(null);
    setMeta(null);

    setTimeout(() => {
      scrollToRef(resultSectionRef);
    }, 60);

    try {
      const requestStart = performance.now();
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bitkiTuru: form.bitkiTuru,
          bolgeler: form.bolgeler,
          belirtiler: form.belirtiler,
          mevsim: form.mevsim,
          sulama: form.sulama,
          ortam: form.ortam,
          sicaklik: form.sicaklik.trim(),
          nem: form.nem.trim(),
          yagis: form.yagis.trim(),
          ekNot: form.ekNot.trim(),
          imageBase64: imagePreview,
          imageMimeType: imageMimeType,
          imageFileName: imageFileName,
        }),
      });

      const payload = (await response.json()) as AnalysisApiResponse | ApiErrorResponse;

      if (!response.ok) {
        const errPayload = payload as ApiErrorResponse;
        setApiError({
          error: errPayload.error || `Sunucu hatası oluştu (HTTP ${response.status}).`,
          details: errPayload.details,
          code: errPayload.code,
        });
        return;
      }

      const okPayload = payload as AnalysisApiResponse;
      const clientTotalSec = ((performance.now() - requestStart) / 1000).toFixed(2);
      const serverTiming = response.headers.get('Server-Timing');
      console.info(
        `[AgroScan] Analiz tamamlandı: istemci=${clientTotalSec}s${serverTiming ? ` (${serverTiming})` : ''}`
      );
      setReport(okPayload.report);
      setMeta(okPayload.meta);
      const savedEntry: SavedAnalysis = {
        id:
          typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
            ? crypto.randomUUID()
            : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
        createdAt: okPayload.meta.analiz_tarihi || new Date().toISOString(),
        report: okPayload.report,
        meta: okPayload.meta,
      };
      setHistory((prev) => [savedEntry, ...prev].slice(0, 50));
    } catch (err) {
      setApiError({
        error: 'Sunucuya bağlanılamadı.',
        details:
          err instanceof Error
            ? err.message
            : 'Lütfen ağ bağlantınızı kontrol edip yeniden deneyin.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-cream-canvas text-ink">
      <Header
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onNewAnalysis={handleResetAll}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-10">
        {activeTab === 'teshis' && (
          <>
            {/* Hero */}
            <section className="relative overflow-hidden rounded-2xl bg-forest text-white p-7 sm:p-10 lg:p-12">
              {/* Subtle botanical linework motif */}
              <svg
                aria-hidden="true"
                viewBox="0 0 360 320"
                className="pointer-events-none hidden md:block absolute right-0 top-0 h-full w-auto text-white/[0.08]"
                fill="none"
              >
                <path
                  d="M270 310 C260 210, 225 130, 120 40"
                  stroke="currentColor"
                  strokeWidth="2"
                />
                <path
                  d="M242 225 C190 215, 145 180, 125 130 C180 140, 225 170, 242 225 Z"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
                <path
                  d="M210 155 C265 140, 305 100, 322 50 C268 62, 226 102, 210 155 Z"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
                <path
                  d="M175 102 C130 92, 92 65, 76 24 C122 32, 160 60, 175 102 Z"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
                <path
                  d="M254 270 C305 262, 336 232, 352 192 C305 200, 272 230, 254 270 Z"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
              </svg>

              <div className="relative z-10 max-w-2xl">
                <p className="text-xs font-medium tracking-wide text-sage-tint/90 mb-3">
                  Bitkini Tanı, Sağlığını Koru
                </p>
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-[1.12]">
                  Yapay zekâ destekli bitki hastalıkları ön değerlendirmesi
                </h1>
                <p className="mt-4 text-sm sm:text-base text-sage-tint/90 leading-relaxed max-w-[60ch]">
                  Fotoğraf ve yetiştirme bilgilerinizi 50 hastalık kaydıyla birlikte değerlendirin; olası nedenleri, risk düzeyini ve güvenli bakım önerilerini dakikalar içinde görün.
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => scrollToRef(formSectionRef)}
                    className="inline-flex items-center gap-2 min-h-[46px] px-5 py-2.5 rounded-lg bg-white text-forest hover:bg-sage-tint text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Analize Başla
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('rehber');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="inline-flex items-center min-h-[46px] px-5 py-2.5 rounded-lg border border-white/25 text-white hover:bg-white/10 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer"
                  >
                    50 Hastalık Rehberi
                  </button>
                </div>

                <div className="mt-8 pt-6 border-t border-white/15 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-sage-tint/85">
                  <span>Domates, salatalık, biber, patates, havuç</span>
                  <span aria-hidden="true">·</span>
                  <span>Gerçek görsel analiz</span>
                  <span aria-hidden="true">·</span>
                  <span>Üyelik veya veritabanı yok</span>
                </div>
              </div>
            </section>

            {/* Form */}
            <div ref={formSectionRef} className="scroll-mt-24">
              <DiagnosisForm
                form={form}
                onChange={setForm}
                imagePreview={imagePreview}
                imageFileName={imageFileName}
                imageFileSize={imageFileSize}
                imageError={imageError}
                onImageSelect={handleImageSelect}
                onImageClear={handleImageClear}
                onSubmit={handleAnalyze}
                isSubmitting={isSubmitting}
                validationError={validationError}
              />
            </div>

            {/* Loading / Error / Report zone */}
            <div ref={resultSectionRef} className="scroll-mt-24">
              {isSubmitting && (
                <section
                  aria-live="polite"
                  className="bg-white border border-sage-border rounded-2xl p-10 sm:p-14 text-center"
                >
                  <Loader2 className="w-8 h-8 animate-spin text-forest mx-auto mb-4" />
                  <h2 className="text-xl font-semibold text-forest">
                    Bitki gözleminiz analiz ediliyor
                  </h2>
                  <p className="text-sm text-ink-muted mt-2 max-w-md mx-auto">
                    Seçilen bitkiye uygun hastalık kayıtları filtrelendi. Fotoğraf ve belirti bilgileriniz Gemini tarafından birlikte inceleniyor...
                  </p>
                </section>
              )}

              {!isSubmitting && apiError && (
                <section
                  role="alert"
                  className="bg-red-50 border border-red-200 rounded-2xl p-6 sm:p-8"
                >
                  <div className="flex items-start gap-3.5">
                    <AlertTriangle className="w-6 h-6 text-red-700 shrink-0 mt-0.5" />
                    <div className="min-w-0 flex-1">
                      <h2 className="text-lg font-semibold text-red-900">
                        Analiz tamamlanamadı
                      </h2>
                      <p className="text-sm text-red-800 mt-1.5 font-medium">
                        {apiError.error}
                      </p>
                      {apiError.details && (
                        <p className="text-sm text-red-700/90 mt-1">
                          {apiError.details}
                        </p>
                      )}
                      <p className="text-xs text-red-700/80 mt-3">
                        Güvenlik gereği hata durumunda sahte veya örnek teşhis sonucu üretilmez.
                      </p>

                      <div className="mt-5 flex flex-wrap items-center gap-2.5">
                        <button
                          type="button"
                          onClick={handleAnalyze}
                          className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-lg bg-red-800 hover:bg-red-900 text-white text-xs font-semibold transition-colors cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          Tekrar Dene
                        </button>
                        <button
                          type="button"
                          onClick={() => scrollToRef(formSectionRef)}
                          className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-lg bg-white border border-red-300 text-red-900 hover:bg-red-100 text-xs font-medium transition-colors cursor-pointer"
                        >
                          <SlidersHorizontal className="w-3.5 h-3.5" />
                          Formu Düzenle
                        </button>
                      </div>
                    </div>
                  </div>
                </section>
              )}

              {!isSubmitting && !apiError && report && meta && (
                <AnalysisReportView
                  report={report}
                  meta={meta}
                  imagePreview={imagePreview}
                  onEditForm={() => scrollToRef(formSectionRef)}
                  onNewAnalysis={handleResetAll}
                />
              )}
            </div>
          </>
        )}

        {activeTab === 'rehber' && (
          <DiseaseGuide onStartWithPlant={handleStartWithPlant} />
        )}

        {activeTab === 'nasil' && (
          <HowItWorks
            onGoToDiagnosis={() => {
              setActiveTab('teshis');
              setTimeout(() => scrollToRef(formSectionRef), 40);
            }}
          />
        )}

        {activeTab === 'gecmis' && (
          <AnalysisHistory
            items={history}
            onOpen={handleOpenHistoryItem}
            onDelete={handleDeleteHistoryItem}
            onClear={handleClearHistory}
          />
        )}
      </main>

      <footer className="border-t border-sage-border bg-white/70 mt-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-ink-muted">
          <p>
            <strong className="text-forest font-semibold">AgroScan AI</strong> · Bitkini Tanı, Sağlığını Koru
          </p>
          <p>
            Ön değerlendirme amaçlıdır; kesin teşhis ve mücadele için yetkili ziraat mühendisine danışın.
          </p>
        </div>
      </footer>
    </div>
  );
}
