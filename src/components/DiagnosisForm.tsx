import { useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  ChevronDown,
  ChevronUp,
  ImagePlus,
  Loader2,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import type {
  AffectedRegion,
  EnvironmentOption,
  PlantType,
  SeasonOption,
  SymptomOption,
  WateringOption,
} from '../types';

export interface FormState {
  bitkiTuru: PlantType;
  bolgeler: AffectedRegion[];
  belirtiler: SymptomOption[];
  mevsim: SeasonOption;
  sulama: WateringOption;
  ortam: EnvironmentOption;
  sicaklik: string;
  nem: string;
  yagis: string;
  ekNot: string;
}

interface DiagnosisFormProps {
  form: FormState;
  onChange: (next: FormState) => void;
  imagePreview: string | null;
  imageFileName: string | null;
  imageFileSize: number | null;
  imageError: string | null;
  onImageSelect: (file: File) => void;
  onImageClear: () => void;
  onSubmit: () => void;
  isSubmitting: boolean;
  validationError: string | null;
}

const PLANT_OPTIONS: Array<{ value: PlantType; label: string; hint: string }> = [
  { value: 'domates', label: 'Domates', hint: 'Solanaceae' },
  { value: 'salatalık', label: 'Salatalık', hint: 'Hıyar / Kabakgiller' },
  { value: 'biber', label: 'Biber', hint: 'Solanaceae' },
  { value: 'patates', label: 'Patates', hint: 'Solanaceae' },
  { value: 'havuç', label: 'Havuç', hint: 'Apiaceae' },
];

const REGION_OPTIONS: Array<{ value: AffectedRegion; label: string }> = [
  { value: 'yaprak', label: 'Yaprak' },
  { value: 'gövde', label: 'Gövde' },
  { value: 'kök', label: 'Kök' },
  { value: 'meyve', label: 'Meyve' },
];

const SYMPTOM_OPTIONS: Array<{ value: SymptomOption; label: string }> = [
  { value: 'sararma', label: 'Sararma' },
  { value: 'kahverengi lekeler', label: 'Kahverengi lekeler' },
  { value: 'beyaz tabaka', label: 'Beyaz tabaka' },
  { value: 'solma', label: 'Solma' },
  { value: 'çürüme', label: 'Çürüme' },
  { value: 'delikler', label: 'Delikler' },
  { value: 'yaprak kıvrılması', label: 'Yaprak kıvrılması' },
];

const SEASON_OPTIONS: SeasonOption[] = ['İlkbahar', 'Yaz', 'Sonbahar', 'Kış'];

const WATERING_OPTIONS: WateringOption[] = [
  'Her gün',
  '2-3 günde bir',
  'Haftada bir',
  'Düzensiz / Toprak kurudukça',
  'Çok sık / Toprak sürekli nemli',
];

const ENVIRONMENT_OPTIONS: Array<{ value: EnvironmentOption; label: string }> = [
  { value: 'sera', label: 'Sera' },
  { value: 'açık tarla', label: 'Açık tarla' },
  { value: 'saksı', label: 'Saksı' },
];

function formatFileSize(bytes: number | null): string {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function DiagnosisForm({
  form,
  onChange,
  imagePreview,
  imageFileName,
  imageFileSize,
  imageError,
  onImageSelect,
  onImageClear,
  onSubmit,
  isSubmitting,
  validationError,
}: DiagnosisFormProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [showExtras, setShowExtras] = useState(false);

  const toggleRegion = (region: AffectedRegion) => {
    const exists = form.bolgeler.includes(region);
    const next = exists
      ? form.bolgeler.filter((r) => r !== region)
      : [...form.bolgeler, region];
    onChange({ ...form, bolgeler: next });
  };

  const toggleSymptom = (symptom: SymptomOption) => {
    const exists = form.belirtiler.includes(symptom);
    const next = exists
      ? form.belirtiler.filter((s) => s !== symptom)
      : [...form.belirtiler, symptom];
    onChange({ ...form, belirtiler: next });
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      onImageSelect(file);
    }
    event.target.value = '';
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      onImageSelect(file);
    }
  };

  const handleFormSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    onSubmit();
  };

  return (
    <form
      onSubmit={handleFormSubmit}
      className="bg-white border border-sage-border rounded-2xl overflow-hidden"
      noValidate
    >
      <div className="px-6 sm:px-8 py-6 border-b border-sage-border bg-cream-surface/40 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h2 className="text-xl sm:text-2xl font-semibold text-forest">
            Bitki Gözlem ve Fotoğraf Formu
          </h2>
          <p className="text-sm text-ink-muted mt-1">
            Gözlemlerinizi ve varsa bitki fotoğrafını paylaşarak 50 hastalık kaydına dayalı ön değerlendirme alın.
          </p>
        </div>
        <span className="text-xs font-mono text-ink-muted shrink-0">
          Kayıt veya üyelik gerekmez
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Photo Upload Column */}
        <div className="lg:col-span-5 p-6 sm:p-8 lg:border-r border-b lg:border-b-0 border-sage-border flex flex-col bg-cream-canvas/40">
          <div className="flex items-baseline justify-between mb-3">
            <label className="text-sm font-semibold text-forest">
              Fotoğraf Yükleme
            </label>
            <span className="text-xs text-ink-muted">JPG, PNG, JPEG · En fazla 8 MB</span>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,.jpg,.jpeg,.png"
            onChange={handleFileChange}
            className="hidden"
          />

          {!imagePreview ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              className={`flex-1 min-h-[260px] rounded-xl border border-dashed flex flex-col items-center justify-center p-6 text-center transition-colors cursor-pointer ${
                isDragging
                  ? 'border-leaf bg-sage-tint'
                  : 'border-sage-border bg-white hover:border-leaf hover:bg-sage-tint/40'
              }`}
            >
              <div className="w-12 h-12 rounded-xl bg-sage-tint text-forest flex items-center justify-center mb-4">
                <ImagePlus className="w-6 h-6" />
              </div>
              <p className="text-sm font-semibold text-forest">
                Bitki fotoğrafını sürükleyin veya seçin
              </p>
              <p className="text-xs text-ink-muted mt-1.5 max-w-[26ch]">
                Sorunlu yaprak, gövde, kök veya meyveyi gün ışığında ve net olarak çekin.
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-forest text-white">
                  <Camera className="w-3.5 h-3.5" />
                  Fotoğraf Seç
                </span>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col">
              <div className="relative rounded-xl overflow-hidden border border-sage-border bg-forest-deep aspect-[4/3] w-full">
                <img
                  src={imagePreview}
                  alt={`${form.bitkiTuru} bitki fotoğrafı önizlemesi`}
                  className="w-full h-full object-contain bg-forest-deep"
                />
              </div>

              <div className="mt-3 flex items-center justify-between gap-3 text-xs text-ink-muted">
                <span className="truncate font-mono" title={imageFileName ?? undefined}>
                  {imageFileName || 'Yüklenen fotoğraf'}
                </span>
                <span className="shrink-0 font-mono tabular-nums">
                  {formatFileSize(imageFileSize)}
                </span>
              </div>

              <div className="mt-4 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-forest bg-white border border-sage-border hover:bg-sage-tint rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Değiştir
                </button>
                <button
                  type="button"
                  onClick={onImageClear}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-red-700 bg-white border border-red-200 hover:bg-red-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Kaldır
                </button>
              </div>
            </div>
          )}

          {imageError && (
            <div className="mt-3 flex items-start gap-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{imageError}</span>
            </div>
          )}

          <div className="mt-6 pt-5 border-t border-sage-border text-xs text-ink-muted space-y-1.5">
            <p className="font-semibold text-forest">Daha doğru ön değerlendirme için</p>
            <p>Mümkünse hem genel bitki görünümünü hem lekenin yakın çekimini tercih edin; gölgeli ve bulanık fotoğraflarda model yetersiz görüntü uyarısı verir.</p>
          </div>
        </div>

        {/* Form Inputs Column */}
        <div className="lg:col-span-7 p-6 sm:p-8 space-y-7">
          {/* 01. Bitki türü */}
          <fieldset>
            <legend className="text-sm font-semibold text-forest mb-3">
              01. Bitki türü
            </legend>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
              {PLANT_OPTIONS.map((opt) => {
                const selected = form.bitkiTuru === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onChange({ ...form, bitkiTuru: opt.value })}
                    className={`min-h-[48px] px-3 py-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                      selected
                        ? 'bg-forest text-white border-forest'
                        : 'bg-white text-ink border-sage-border hover:border-leaf hover:bg-sage-tint/50'
                    }`}
                    aria-pressed={selected}
                  >
                    <span className="block text-sm font-medium whitespace-nowrap">
                      {opt.label}
                    </span>
                    <span
                      className={`block text-[11px] truncate ${
                        selected ? 'text-sage-tint/90' : 'text-ink-muted'
                      }`}
                    >
                      {opt.hint}
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* 02. Sorunlu bölge */}
          <fieldset>
            <div className="flex items-baseline justify-between mb-3">
              <legend className="text-sm font-semibold text-forest">
                02. Sorunlu bölge
              </legend>
              <span className="text-xs text-ink-muted">Birden fazla seçilebilir</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {REGION_OPTIONS.map((opt) => {
                const selected = form.bolgeler.includes(opt.value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => toggleRegion(opt.value)}
                    className={`min-h-[44px] px-4 py-2 rounded-lg border text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      selected
                        ? 'bg-sage-tint text-forest border-leaf font-semibold'
                        : 'bg-white text-ink border-sage-border hover:border-leaf/60 hover:bg-cream-canvas'
                    }`}
                    aria-pressed={selected}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* 03. Belirtiler */}
          <fieldset>
            <div className="flex items-baseline justify-between mb-3">
              <legend className="text-sm font-semibold text-forest">
                03. Gözlenen belirtiler
              </legend>
              <span className="text-xs text-ink-muted">
                {form.belirtiler.length > 0
                  ? `${form.belirtiler.length} belirti seçildi`
                  : 'Birden fazla seçilebilir'}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {SYMPTOM_OPTIONS.map((opt) => {
                const selected = form.belirtiler.includes(opt.value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => toggleSymptom(opt.value)}
                    className={`min-h-[42px] px-4 py-2 rounded-lg border text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      selected
                        ? 'bg-sage-tint text-forest border-leaf font-semibold'
                        : 'bg-white text-ink border-sage-border hover:border-leaf/60 hover:bg-cream-canvas'
                    }`}
                    aria-pressed={selected}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* 04. Yetiştirme koşulları */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2 border-t border-sage-border">
            <fieldset>
              <legend className="text-sm font-semibold text-forest mb-2.5">
                04. Mevsim
              </legend>
              <div className="grid grid-cols-2 gap-2">
                {SEASON_OPTIONS.map((season) => {
                  const selected = form.mevsim === season;
                  return (
                    <button
                      key={season}
                      type="button"
                      onClick={() => onChange({ ...form, mevsim: season })}
                      className={`min-h-[42px] px-3 py-2 rounded-lg border text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        selected
                          ? 'bg-forest text-white border-forest'
                          : 'bg-white text-ink border-sage-border hover:border-leaf/60'
                      }`}
                      aria-pressed={selected}
                    >
                      {season}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <fieldset>
              <legend className="text-sm font-semibold text-forest mb-2.5">
                05. Yetiştirme ortamı
              </legend>
              <div className="grid grid-cols-3 gap-2">
                {ENVIRONMENT_OPTIONS.map((env) => {
                  const selected = form.ortam === env.value;
                  return (
                    <button
                      key={env.value}
                      type="button"
                      onClick={() => onChange({ ...form, ortam: env.value })}
                      className={`min-h-[42px] px-2 py-2 rounded-lg border text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        selected
                          ? 'bg-forest text-white border-forest'
                          : 'bg-white text-ink border-sage-border hover:border-leaf/60'
                      }`}
                      aria-pressed={selected}
                    >
                      {env.label}
                    </button>
                  );
                })}
              </div>

              <div className="mt-4">
                <label htmlFor="sulama-select" className="block text-sm font-semibold text-forest mb-2">
                  06. Sulama sıklığı
                </label>
                <select
                  id="sulama-select"
                  value={form.sulama}
                  onChange={(e) =>
                    onChange({ ...form, sulama: e.target.value as WateringOption })
                  }
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-sage-border bg-white text-sm text-ink focus:border-leaf"
                >
                  {WATERING_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>
            </fieldset>
          </div>

          {/* Optional extra context */}
          <div className="pt-2 border-t border-sage-border">
            <button
              type="button"
              onClick={() => setShowExtras((prev) => !prev)}
              className="w-full flex items-center justify-between py-2 text-sm font-medium text-ink-muted hover:text-forest transition-colors cursor-pointer"
              aria-expanded={showExtras}
            >
              <span>Ek çevre ve gözlem notları (isteğe bağlı)</span>
              {showExtras ? (
                <ChevronUp className="w-4 h-4 shrink-0" />
              ) : (
                <ChevronDown className="w-4 h-4 shrink-0" />
              )}
            </button>

            {showExtras && (
              <div className="mt-3 space-y-4 pb-2">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="sicaklik-input" className="block text-xs font-medium text-ink-muted mb-1">
                      Ortam sıcaklığı
                    </label>
                    <input
                      id="sicaklik-input"
                      type="text"
                      value={form.sicaklik}
                      onChange={(e) => onChange({ ...form, sicaklik: e.target.value })}
                      placeholder="Örn: 22–28 °C"
                      className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-sage-border bg-white text-sm text-ink placeholder:text-ink-muted/60 focus:border-leaf"
                    />
                  </div>
                  <div>
                    <label htmlFor="nem-input" className="block text-xs font-medium text-ink-muted mb-1">
                      Bağıl nem
                    </label>
                    <input
                      id="nem-input"
                      type="text"
                      value={form.nem}
                      onChange={(e) => onChange({ ...form, nem: e.target.value })}
                      placeholder="Örn: Yüksek (%75+)"
                      className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-sage-border bg-white text-sm text-ink placeholder:text-ink-muted/60 focus:border-leaf"
                    />
                  </div>
                  <div>
                    <label htmlFor="yagis-input" className="block text-xs font-medium text-ink-muted mb-1">
                      Yağış / yaprak ıslaklığı
                    </label>
                    <input
                      id="yagis-input"
                      type="text"
                      value={form.yagis}
                      onChange={(e) => onChange({ ...form, yagis: e.target.value })}
                      placeholder="Örn: Son 3 gün yağışlı"
                      className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-sage-border bg-white text-sm text-ink placeholder:text-ink-muted/60 focus:border-leaf"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="ek-not-input" className="block text-xs font-medium text-ink-muted mb-1">
                    Belirtinin başlangıcı ve yayılımı
                  </label>
                  <textarea
                    id="ek-not-input"
                    rows={3}
                    value={form.ekNot}
                    onChange={(e) => onChange({ ...form, ekNot: e.target.value })}
                    placeholder="Örn: Alt yapraklardan başladı, son 5 günde üst yapraklara yayıldı; yakınlarda benzer bitki yok."
                    className="w-full px-3 py-2 rounded-lg border border-sage-border bg-white text-sm text-ink placeholder:text-ink-muted/60 focus:border-leaf resize-y"
                  />
                </div>
              </div>
            )}
          </div>

          {validationError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 px-4 py-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-sm"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
              <span>{validationError}</span>
            </div>
          )}

          <div className="pt-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <p className="text-xs text-ink-muted max-w-[42ch]">
              Sonuçlar yapay zekâ destekli ön değerlendirmedir; kesin teşhis veya laboratuvar raporu değildir.
            </p>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center justify-center gap-2 min-h-[48px] px-7 py-3 rounded-lg bg-forest hover:bg-forest-mid disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Analiz ediliyor...
                </>
              ) : (
                'Ön Değerlendirmeyi Başlat'
              )}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
