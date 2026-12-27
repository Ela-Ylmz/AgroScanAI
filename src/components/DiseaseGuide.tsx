import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Loader2,
  Search,
} from 'lucide-react';
import type { DiseaseRecord, PlantType } from '../types';

interface DiseaseGuideProps {
  onStartWithPlant: (plant: PlantType) => void;
}

const PLANT_FILTERS = [
  { id: 'tümü', label: 'Tümü' },
  { id: 'domates', label: 'Domates' },
  { id: 'salatalık', label: 'Salatalık' },
  { id: 'biber', label: 'Biber' },
  { id: 'patates', label: 'Patates' },
  { id: 'havuç', label: 'Havuç' },
  { id: 'diğer', label: 'Diğer' },
];

const GROUP_FILTERS = [
  { id: 'tümü', label: 'Tüm etmenler' },
  { id: 'mantar', label: 'Mantar' },
  { id: 'oomiset', label: 'Oomiset' },
  { id: 'bakteri', label: 'Bakteri' },
  { id: 'virüs', label: 'Virüs' },
  { id: 'nematod', label: 'Nematod' },
];

function detectSupportedPlant(hosts: string): PlantType | null {
  const lower = hosts.toLocaleLowerCase('tr-TR');
  if (lower.includes('domates')) return 'domates';
  if (lower.includes('hıyar') || lower.includes('salatalık')) return 'salatalık';
  if (lower.includes('biber')) return 'biber';
  if (lower.includes('patates')) return 'patates';
  if (lower.includes('havuç')) return 'havuç';
  return null;
}

export function DiseaseGuide({ onStartWithPlant }: DiseaseGuideProps) {
  const [records, setRecords] = useState<DiseaseRecord[]>([]);
  const [totalCount, setTotalCount] = useState<number>(50);
  const [plantFilter, setPlantFilter] = useState('tümü');
  const [groupFilter, setGroupFilter] = useState('tümü');
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    async function loadDiseases() {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        if (plantFilter !== 'tümü') params.set('plant', plantFilter);
        if (groupFilter !== 'tümü') params.set('group', groupFilter);
        if (searchTerm.trim()) params.set('q', searchTerm.trim());

        const res = await fetch(`/api/diseases?${params.toString()}`, {
          signal: controller.signal,
        });
        if (!res.ok) {
          throw new Error(`Referans veri seti yüklenemedi (HTTP ${res.status}).`);
        }
        const data = (await res.json()) as {
          total: number;
          count: number;
          items: DiseaseRecord[];
        };
        setTotalCount(data.total);
        setRecords(data.items);
      } catch (err) {
        if ((err as Error).name === 'AbortError') return;
        setError(
          err instanceof Error
            ? err.message
            : 'Hastalık rehberi yüklenirken hata oluştu.'
        );
      } finally {
        setLoading(false);
      }
    }

    const timer = setTimeout(loadDiseases, searchTerm ? 200 : 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [plantFilter, groupFilter, searchTerm]);

  return (
    <section className="space-y-6" aria-label="Referans hastalık rehberi">
      <div className="bg-white border border-sage-border rounded-2xl p-6 sm:p-8">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 pb-6 border-b border-sage-border">
          <div>
            <p className="text-xs font-mono text-forest-mid mb-1.5 tabular-nums">
              Referans veri seti · {totalCount} kayıt
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-forest">
              Bitki Hastalıkları Rehberi
            </h2>
            <p className="text-sm text-ink-muted mt-1.5 max-w-2xl">
              Ön değerlendirme motorunun kaynak aldığı 50 hastalık kaydını bitki türüne, etmen grubuna veya belirti anahtar kelimesine göre inceleyin.
            </p>
          </div>
          <p className="text-xs text-ink-muted font-mono tabular-nums shrink-0">
            {records.length} kayıt gösteriliyor
          </p>
        </div>

        <div className="pt-6 space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Hastalık adı, bilimsel etmen, belirti veya konukçu ara..."
              className="w-full min-h-[46px] pl-10 pr-4 py-2 rounded-lg border border-sage-border bg-cream-canvas/50 text-sm text-ink placeholder:text-ink-muted/70 focus:bg-white focus:border-leaf"
            />
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {PLANT_FILTERS.map((f) => {
                const active = plantFilter === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setPlantFilter(f.id)}
                    className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-forest text-white'
                        : 'bg-cream-canvas text-ink-muted hover:text-forest hover:bg-sage-tint'
                    }`}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {GROUP_FILTERS.map((g) => {
                const active = groupFilter === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setGroupFilter(g.id)}
                    className={`min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-sage-tint text-forest border-leaf font-semibold'
                        : 'bg-white text-ink-muted border-sage-border hover:text-forest hover:border-leaf/50'
                    }`}
                  >
                    {g.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {loading && (
        <div className="bg-white border border-sage-border rounded-2xl p-12 flex flex-col items-center justify-center text-ink-muted">
          <Loader2 className="w-6 h-6 animate-spin text-forest mb-3" />
          <p className="text-sm">Hastalık kayıtları yükleniyor...</p>
        </div>
      )}

      {!loading && error && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-6 flex items-start gap-3 text-red-800 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Veri seti yüklenemedi</p>
            <p className="mt-1">{error}</p>
          </div>
        </div>
      )}

      {!loading && !error && records.length === 0 && (
        <div className="bg-white border border-sage-border rounded-2xl p-10 text-center text-sm text-ink-muted">
          Arama ve filtre ölçütlerinize uyan hastalık kaydı bulunamadı.
        </div>
      )}

      {!loading && !error && records.length > 0 && (
        <div className="bg-white border border-sage-border rounded-2xl divide-y divide-sage-border overflow-hidden">
          {records.map((item) => {
            const isExpanded = expandedId === item.id;
            const supportedPlant = detectSupportedPlant(item.konukcu_bitkiler);
            return (
              <div key={item.id} className="transition-colors hover:bg-cream-canvas/30">
                <button
                  type="button"
                  onClick={() => setExpandedId(isExpanded ? null : item.id)}
                  className="w-full px-6 py-5 flex items-start justify-between gap-4 text-left cursor-pointer"
                  aria-expanded={isExpanded}
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-ink-muted mb-1">
                      <span className="font-mono tabular-nums text-forest-mid">
                        #{String(item.id).padStart(2, '0')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{item.etmen_grubu}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.konukcu_bitkiler}</span>
                    </div>
                    <h3 className="text-base sm:text-lg font-semibold text-forest">
                      {item.hastalik}
                    </h3>
                    <p className="text-sm text-ink-muted mt-1 line-clamp-2">
                      {item.belirti_ozeti}
                    </p>
                  </div>

                  <span className="mt-1 shrink-0 text-ink-muted">
                    {isExpanded ? (
                      <ChevronUp className="w-5 h-5" />
                    ) : (
                      <ChevronDown className="w-5 h-5" />
                    )}
                  </span>
                </button>

                {isExpanded && (
                  <div className="px-6 pb-6 pt-2 border-t border-sage-border/70 bg-cream-canvas/40 space-y-4 text-sm">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3">
                      <div>
                        <p className="text-xs font-semibold text-forest mb-1">
                          Bilimsel etmen
                        </p>
                        <p className="text-ink-muted italic">{item.etmen_bilimsel_ad}</p>
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-forest mb-1">
                          Bulaşma ve yayılma
                        </p>
                        <p className="text-ink-muted">{item.bulasma_yayilma || '—'}</p>
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-forest mb-1">
                          Sık görüldüğü dönem
                        </p>
                        <p className="text-ink-muted">{item.mevsim_donem}</p>
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-forest mb-1">
                          Destekleyen koşullar
                        </p>
                        <p className="text-ink-muted">{item.destekleyen_kosullar}</p>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-sage-border/70">
                      <p className="text-xs font-semibold text-forest mb-1">
                        Önleme ve güvenli yaklaşım
                      </p>
                      <p className="text-ink">{item.onleme_mucadele}</p>
                    </div>

                    <div className="pt-3 border-t border-sage-border/70 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <p className="text-xs text-ink-muted max-w-2xl">
                        {item.yorum_notu}
                      </p>
                      {supportedPlant && (
                        <button
                          type="button"
                          onClick={() => onStartWithPlant(supportedPlant)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-forest hover:bg-forest-mid text-white text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Bu bitkiyle analiz yap
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
