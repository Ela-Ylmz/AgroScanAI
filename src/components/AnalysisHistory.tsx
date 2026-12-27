import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowUpDown,
  BarChart3,
  Clock,
  Eye,
  Filter,
  History,
  Leaf,
  Sprout,
  Trash2,
} from 'lucide-react';
import type { PlantType, RiskLevel, SavedAnalysis } from '../types';

interface AnalysisHistoryProps {
  items: SavedAnalysis[];
  onOpen: (item: SavedAnalysis) => void;
  onDelete: (id: string) => void;
  onClear: () => void;
}

type SortOrder = 'newest' | 'oldest';
type PlantFilter = 'tümü' | PlantType;

const PLANT_LABELS: Record<PlantType, string> = {
  domates: 'Domates',
  salatalık: 'Salatalık',
  biber: 'Biber',
  patates: 'Patates',
  havuç: 'Havuç',
};

const PLANT_ORDER: PlantType[] = ['domates', 'salatalık', 'biber', 'patates', 'havuç'];

const RISK_ORDER: RiskLevel[] = ['Yüksek', 'Orta', 'Düşük', 'Belirsiz'];

function getRiskStyle(risk: RiskLevel) {
  switch (risk) {
    case 'Yüksek':
      return {
        badge: 'bg-red-50 text-red-800 border-red-200',
        bar: 'bg-red-600',
      };
    case 'Orta':
      return {
        badge: 'bg-amber-50 text-amber-800 border-amber-200',
        bar: 'bg-amber-500',
      };
    case 'Düşük':
      return {
        badge: 'bg-sage-tint text-forest border-sage-border',
        bar: 'bg-leaf',
      };
    default:
      return {
        badge: 'bg-slate-100 text-slate-700 border-slate-200',
        bar: 'bg-slate-400',
      };
  }
}

function getItemRisk(item: SavedAnalysis): RiskLevel {
  const risk = item.report.adaylar?.[0]?.risk;
  if (risk === 'Yüksek' || risk === 'Orta' || risk === 'Düşük' || risk === 'Belirsiz') {
    return risk;
  }
  return 'Belirsiz';
}

function getPlantLabel(plant: PlantType): string {
  return PLANT_LABELS[plant] ?? plant;
}

function getTimestamp(iso: string): number {
  const parsed = new Date(iso).getTime();
  return Number.isNaN(parsed) ? 0 : parsed;
}

function formatDate(date: string): string {
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return 'Tarih bilinmiyor';

  return parsed.toLocaleString('tr-TR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export function AnalysisHistory({
  items,
  onOpen,
  onDelete,
  onClear,
}: AnalysisHistoryProps) {
  const [selectedPlant, setSelectedPlant] = useState<PlantFilter>('tümü');
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest');

  const stats = useMemo(() => {
    const plantCounts: Record<string, number> = {};
    const riskCounts: Record<RiskLevel, number> = {
      Yüksek: 0,
      Orta: 0,
      Düşük: 0,
      Belirsiz: 0,
    };

    for (const item of items) {
      const plant = item.meta.secilen_bitki;
      plantCounts[plant] = (plantCounts[plant] ?? 0) + 1;

      const risk = getItemRisk(item);
      riskCounts[risk] += 1;
    }

    let maxCount = 0;
    for (const count of Object.values(plantCounts)) {
      if (count > maxCount) maxCount = count;
    }

    const topPlants =
      maxCount > 0
        ? Object.entries(plantCounts)
            .filter(([, count]) => count === maxCount)
            .map(([plant]) => getPlantLabel(plant as PlantType))
        : [];

    const topPlantLabel =
      topPlants.length === 0
        ? '—'
        : topPlants.length === 1
          ? topPlants[0]
          : topPlants.length === 2
            ? `${topPlants[0]}, ${topPlants[1]}`
            : `${topPlants[0]} (+${topPlants.length - 1})`;

    const photoCount = items.filter((item) => item.meta.fotograf_eklendi).length;

    return {
      total: items.length,
      photoCount,
      plantCounts,
      topPlantLabel,
      topPlantCount: maxCount,
      riskCounts,
    };
  }, [items]);

  const visibleItems = useMemo(() => {
    const filtered =
      selectedPlant === 'tümü'
        ? items
        : items.filter((item) => item.meta.secilen_bitki === selectedPlant);

    return [...filtered].sort((a, b) => {
      const diff = getTimestamp(a.createdAt) - getTimestamp(b.createdAt);
      return sortOrder === 'newest' ? -diff : diff;
    });
  }, [items, selectedPlant, sortOrder]);

  return (
    <section className="space-y-6" aria-label="Analiz geçmişi ve istatistikler">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 text-xs font-semibold tracking-wide text-leaf uppercase">
            <History className="w-4 h-4" />
            <span>Kayıtlarınız</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-forest">
            Analiz Geçmişi
          </h1>
          <p className="mt-1.5 text-sm text-ink-muted">
            Daha önce yaptığınız bitki analizlerini inceleyin, filtreleyin ve özet istatistikleri görün.
          </p>
        </div>

        {items.length > 0 && (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-2 min-h-[42px] rounded-lg border border-red-200 bg-white px-4 py-2 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50 cursor-pointer whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Tümünü Temizle
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-sage-border bg-white px-6 py-16 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-sage-tint text-forest">
            <Sprout className="w-7 h-7" />
          </div>
          <h2 className="text-lg font-semibold text-forest">
            Henüz analiz kaydınız yok
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-ink-muted">
            İlk bitki analizinizi yaptığınızda sonuçlarınız ve özet istatistikleriniz burada listelenecek.
          </p>
        </div>
      ) : (
        <>
          {/* Statistics panel */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4">
            {/* Total count */}
            <div className="lg:col-span-3 rounded-2xl border border-sage-border bg-white p-5 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2 text-xs font-medium text-ink-muted">
                <span>Toplam Analiz</span>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-sage-tint text-forest">
                  <BarChart3 className="w-4 h-4" />
                </span>
              </div>
              <div className="mt-4">
                <p className="text-3xl font-bold text-forest tabular-nums leading-none">
                  {stats.total}
                </p>
                <p className="mt-2 text-xs text-ink-muted">
                  {stats.photoCount} fotoğraflı · {stats.total - stats.photoCount} metin tabanlı
                </p>
              </div>
            </div>

            {/* Most analyzed plant */}
            <div className="lg:col-span-3 rounded-2xl border border-sage-border bg-white p-5 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2 text-xs font-medium text-ink-muted">
                <span>En Çok Analiz Edilen</span>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-sage-tint text-forest">
                  <Leaf className="w-4 h-4" />
                </span>
              </div>
              <div className="mt-4">
                <p
                  className="text-xl font-bold text-forest leading-snug truncate"
                  title={stats.topPlantLabel}
                >
                  {stats.topPlantLabel}
                </p>
                <p className="mt-2 text-xs text-ink-muted tabular-nums">
                  {stats.topPlantCount} analiz kaydı
                </p>
              </div>
            </div>

            {/* Risk distribution */}
            <div className="sm:col-span-2 lg:col-span-6 rounded-2xl border border-sage-border bg-white p-5">
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-xs font-medium text-ink-muted">
                  Risk Seviyesi Dağılımı
                </span>
                <span className="text-[11px] font-mono text-ink-muted tabular-nums">
                  n = {stats.total}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5">
                {RISK_ORDER.map((risk) => {
                  const count = stats.riskCounts[risk];
                  const pct = stats.total > 0 ? Math.round((count / stats.total) * 100) : 0;
                  const style = getRiskStyle(risk);
                  return (
                    <div key={risk} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-ink">{risk}</span>
                        <span className="font-mono text-ink-muted tabular-nums">
                          {count} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-cream-surface overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${style.bar}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Filter & sort bar */}
          <div className="rounded-2xl border border-sage-border bg-white p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest mr-1">
                <Filter className="w-3.5 h-3.5" />
                Bitki:
              </span>
              <button
                type="button"
                onClick={() => setSelectedPlant('tümü')}
                className={`min-h-[34px] px-3 py-1 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  selectedPlant === 'tümü'
                    ? 'bg-forest text-white border-forest'
                    : 'bg-cream-canvas/60 text-ink border-sage-border hover:border-leaf hover:bg-sage-tint/60'
                }`}
                aria-pressed={selectedPlant === 'tümü'}
              >
                Tümü ({stats.total})
              </button>
              {PLANT_ORDER.map((plant) => {
                const count = stats.plantCounts[plant] ?? 0;
                const active = selectedPlant === plant;
                return (
                  <button
                    key={plant}
                    type="button"
                    onClick={() => setSelectedPlant(plant)}
                    className={`min-h-[34px] px-3 py-1 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-forest text-white border-forest'
                        : 'bg-white text-ink border-sage-border hover:border-leaf hover:bg-sage-tint/60'
                    } ${count === 0 && !active ? 'opacity-65' : ''}`}
                    aria-pressed={active}
                  >
                    {getPlantLabel(plant)} ({count})
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <label
                htmlFor="history-sort-select"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest whitespace-nowrap"
              >
                <ArrowUpDown className="w-3.5 h-3.5" />
                Sırala:
              </label>
              <select
                id="history-sort-select"
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value as SortOrder)}
                className="min-h-[36px] rounded-lg border border-sage-border bg-white px-3 py-1.5 text-xs font-medium text-ink focus:border-leaf cursor-pointer"
              >
                <option value="newest">En yeniden en eskiye</option>
                <option value="oldest">En eskiden en yeniye</option>
              </select>
            </div>
          </div>

          {/* Filtered count hint */}
          <div className="flex items-center justify-between text-xs text-ink-muted px-1">
            <span>
              {selectedPlant === 'tümü'
                ? `${visibleItems.length} kayıt gösteriliyor`
                : `${getPlantLabel(selectedPlant)} için ${visibleItems.length} / ${stats.total} kayıt gösteriliyor`}
            </span>
            {selectedPlant !== 'tümü' && (
              <button
                type="button"
                onClick={() => setSelectedPlant('tümü')}
                className="text-forest font-medium hover:underline cursor-pointer"
              >
                Filtreyi temizle
              </button>
            )}
          </div>

          {/* Items list */}
          {visibleItems.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-sage-border bg-white px-6 py-12 text-center">
              <p className="text-base font-semibold text-forest">
                {getPlantLabel(selectedPlant as PlantType)} için kayıtlı analiz bulunamadı
              </p>
              <p className="mt-1.5 text-sm text-ink-muted">
                Mevcut kayıtlarınız silinmedi; diğer bitki türlerini görmek için filtreyi temizleyebilirsiniz.
              </p>
              <button
                type="button"
                onClick={() => setSelectedPlant('tümü')}
                className="mt-4 inline-flex items-center min-h-[38px] rounded-lg bg-sage-tint px-4 py-2 text-xs font-semibold text-forest border border-sage-border hover:bg-forest hover:text-white transition-colors cursor-pointer"
              >
                Tüm kayıtları göster
              </button>
            </div>
          ) : (
            <div className="space-y-3.5">
              {visibleItems.map((item) => {
                const candidate = item.report.adaylar?.[0];
                const risk = getItemRisk(item);
                const riskStyle = getRiskStyle(risk);

                return (
                  <article
                    key={item.id}
                    className="rounded-2xl border border-sage-border bg-white p-5 transition-colors hover:border-leaf/70"
                  >
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                      <div className="min-w-0 flex-1">
                        <div className="mb-2 flex flex-wrap items-center gap-2">
                          <span className="rounded-md bg-sage-tint border border-sage-border px-2.5 py-0.5 text-xs font-semibold text-forest">
                            {getPlantLabel(item.meta.secilen_bitki)}
                          </span>
                          <span
                            className={`rounded-md border px-2.5 py-0.5 text-xs font-semibold ${riskStyle.badge}`}
                          >
                            {risk} risk
                          </span>
                          <span className="text-xs text-ink-muted">
                            {item.meta.fotograf_eklendi ? 'Fotoğraflı' : 'Metin tabanlı'}
                          </span>
                        </div>

                        <h2 className="text-lg font-semibold text-forest">
                          {candidate?.ad || 'Analiz sonucu'}
                        </h2>

                        <p className="mt-1 flex items-center gap-1.5 text-xs text-ink-muted font-mono">
                          <Clock className="w-3.5 h-3.5 shrink-0" />
                          <span>{formatDate(item.createdAt)}</span>
                        </p>

                        {item.report.genel_degerlendirme && (
                          <p className="mt-2.5 line-clamp-2 text-sm text-ink-muted leading-relaxed">
                            {item.report.genel_degerlendirme}
                          </p>
                        )}
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onOpen(item)}
                          className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 min-h-[40px] rounded-lg bg-forest px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-forest-mid cursor-pointer whitespace-nowrap"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Görüntüle
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(item.id)}
                          aria-label="Analiz kaydını sil"
                          className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] rounded-lg border border-sage-border bg-white p-2 text-ink-muted transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      <p className="flex items-center gap-2 text-xs text-ink-muted">
        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
        <span>
          Analiz kayıtları ve istatistikler yalnızca bu tarayıcıdaki yerel depolamada saklanır ve hesaplanır.
        </span>
      </p>
    </section>
  );
}
