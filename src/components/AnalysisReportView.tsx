import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  FileDown,
  HelpCircle,
  Info,
  Printer,
  RotateCcw,
  ShieldAlert,
  SlidersHorizontal,
} from 'lucide-react';
import { exportReportAsPdf } from '../utils/exportReportPdf';
import type {
  AnalysisCandidate,
  AnalysisMeta,
  AnalysisReport,
  ConfidenceLevel,
  RiskLevel,
} from '../types';

interface AnalysisReportViewProps {
  report: AnalysisReport;
  meta: AnalysisMeta;
  imagePreview: string | null;
  onEditForm: () => void;
  onNewAnalysis: () => void;
}

function getRiskPresentation(risk: RiskLevel) {
  switch (risk) {
    case 'Yüksek':
      return {
        label: 'Risk: Yüksek',
        className: 'text-red-800 bg-red-50 border-red-200',
        Icon: ShieldAlert,
      };
    case 'Orta':
      return {
        label: 'Risk: Orta',
        className: 'text-amber-800 bg-amber-50 border-amber-200',
        Icon: AlertTriangle,
      };
    case 'Düşük':
      return {
        label: 'Risk: Düşük',
        className: 'text-forest bg-sage-tint border-sage-border',
        Icon: CheckCircle2,
      };
    default:
      return {
        label: 'Risk: Belirsiz',
        className: 'text-slate-700 bg-slate-100 border-slate-200',
        Icon: HelpCircle,
      };
  }
}

function getConfidenceBars(guven: ConfidenceLevel): number {
  if (guven === 'Yüksek') return 3;
  if (guven === 'Orta') return 2;
  return 1;
}

function formatDateTr(iso: string): string {
  try {
    return new Intl.DateTimeFormat('tr-TR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function capitalizeTr(value: string): string {
  if (!value) return '';
  return value.charAt(0).toLocaleUpperCase('tr-TR') + value.slice(1);
}

function CandidateCard({
  candidate,
  index,
}: {
  candidate: AnalysisCandidate;
  index: number;
}) {
  const riskInfo = getRiskPresentation(candidate.risk);
  const RiskIcon = riskInfo.Icon;
  const confBars = getConfidenceBars(candidate.guven);
  const orderLabel = String(index + 1).padStart(2, '0');

  return (
    <article className="bg-white border border-sage-border rounded-2xl overflow-hidden flex flex-col">
      <div className="p-6 sm:p-7 border-b border-sage-border">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-muted mb-2">
              <span className="font-mono tabular-nums text-forest font-medium">
                {orderLabel}.
              </span>
              <span>{candidate.tur}</span>
              {candidate.etmen_grubu && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{candidate.etmen_grubu}</span>
                </>
              )}
            </div>
            <h3 className="text-xl sm:text-2xl font-semibold text-forest leading-snug">
              {candidate.ad}
            </h3>
            {candidate.etmen_bilimsel_ad && (
              <p className="text-xs text-ink-muted italic mt-1">
                {candidate.etmen_bilimsel_ad}
              </p>
            )}
          </div>

          <div className="flex flex-col sm:items-end gap-2 shrink-0">
            <div
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap ${riskInfo.className}`}
            >
              <RiskIcon className="w-3.5 h-3.5 shrink-0" />
              <span>{riskInfo.label}</span>
            </div>

            <div
              className="flex items-center gap-2 text-xs text-ink-muted"
              title="Modelin nitel değerlendirmesidir; doğrulanmış laboratuvar istatistiği değildir."
            >
              <span>Tahmini güven: <strong className="text-ink font-semibold">{candidate.guven}</strong></span>
              <span className="inline-flex items-center gap-0.5" aria-hidden="true">
                {[1, 2, 3].map((step) => (
                  <span
                    key={step}
                    className={`w-2.5 h-1.5 rounded-[2px] ${
                      step <= confBars ? 'bg-forest' : 'bg-sage-border'
                    }`}
                  />
                ))}
              </span>
            </div>
          </div>
        </div>

        <p className="mt-4 text-sm sm:text-[15px] leading-relaxed text-ink">
          {candidate.aciklama}
        </p>

        <div className="mt-5 pt-4 border-t border-sage-border grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div>
            <p className="font-semibold text-forest mb-1">Konukçu uyumu</p>
            <p className="text-ink-muted leading-relaxed">{candidate.konukcu_uyumu}</p>
          </div>
          <div>
            <p className="font-semibold text-forest mb-1">Mevsim uyumu</p>
            <p className="text-ink-muted leading-relaxed">{candidate.mevsim_uyumu}</p>
          </div>
          <div>
            <p className="font-semibold text-forest mb-1">Koşul uyumu</p>
            <p className="text-ink-muted leading-relaxed">{candidate.kosul_uyumu}</p>
          </div>
        </div>
      </div>

      <div className="p-6 sm:p-7 space-y-6 flex-1 bg-cream-canvas/30">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h4 className="text-sm font-semibold text-forest mb-2.5">
              Belirti eşleşmesi
            </h4>
            {candidate.belirti_eslesmesi.length > 0 ? (
              <ul className="space-y-1.5 text-sm text-ink">
                {candidate.belirti_eslesmesi.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-leaf mt-1.5 w-1.5 h-1.5 rounded-full bg-leaf shrink-0" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-ink-muted">Doğrudan eşleşen belirti listelenmedi.</p>
            )}
          </div>

          <div>
            <h4 className="text-sm font-semibold text-forest mb-2.5">
              Olası nedenler
            </h4>
            {candidate.olasi_nedenler.length > 0 ? (
              <ul className="space-y-1.5 text-sm text-ink">
                {candidate.olasi_nedenler.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-forest shrink-0" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-ink-muted">Ek neden belirtilmedi.</p>
            )}
          </div>
        </div>

        {candidate.celiskili_bulgular.length > 0 && (
          <div className="pt-4 border-t border-sage-border">
            <h4 className="text-sm font-semibold text-amber-900 mb-2">
              Dikkat çeken uyumsuzluklar veya belirsizlikler
            </h4>
            <ul className="space-y-1.5 text-sm text-ink-muted">
              {candidate.celiskili_bulgular.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-amber-600 shrink-0" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="pt-5 border-t border-sage-border grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h4 className="text-sm font-semibold text-forest mb-2.5">
              Koruyucu önlemler
            </h4>
            <ul className="space-y-1.5 text-sm text-ink">
              {candidate.onleme.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-leaf shrink-0" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-forest mb-2.5">
              Güvenli bakım ve müdahale önerileri
            </h4>
            <ul className="space-y-1.5 text-sm text-ink">
              {candidate.mudahale.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-forest-mid shrink-0" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </article>
  );
}

export function AnalysisReportView({
  report,
  meta,
  imagePreview,
  onEditForm,
  onNewAnalysis,
}: AnalysisReportViewProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyReport = async () => {
    const lines = [
      `AgroScan AI Ön Değerlendirme Raporu`,
      `Bitki: ${capitalizeTr(meta.secilen_bitki)}`,
      `Tarih: ${formatDateTr(meta.analiz_tarihi)}`,
      `Görsel Tespiti: ${report.bitki_tespiti}`,
      ``,
      `Görsel Değerlendirme:`,
      report.gorsel_degerlendirme,
      ``,
      `Genel Değerlendirme:`,
      report.genel_degerlendirme,
      ``,
    ];

    if (report.adaylar.length > 0) {
      lines.push(`Olası Nedenler / Adaylar:`);
      report.adaylar.forEach((c, idx) => {
        lines.push(
          `${idx + 1}. ${c.ad} (${c.tur}) — ${c.risk} risk, Tahmini güven: ${c.guven}`,
          `   ${c.aciklama}`,
          `   Önleme: ${c.onleme.join('; ')}`,
          `   Müdahale: ${c.mudahale.join('; ')}`,
          ``
        );
      });
    } else {
      lines.push(`Olası aday üretilmedi (mevcut bulgular yetersiz).`, ``);
    }

    if (report.ek_bilgi_ihtiyaci.length > 0) {
      lines.push(`Ek Bilgi İhtiyacı:`, ...report.ek_bilgi_ihtiyaci.map((q) => `- ${q}`), ``);
    }

    lines.push(`Uyarı: ${report.genel_uyari}`);

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section className="space-y-6 print-container" aria-label="Ön değerlendirme raporu">
      {/* Header summary */}
      <div className="bg-white border border-sage-border rounded-2xl p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-6 border-b border-sage-border">
          <div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-muted mb-2">
              <span className="font-mono tabular-nums">{formatDateTr(meta.analiz_tarihi)}</span>
              <span aria-hidden="true">·</span>
              <span>
                {meta.eslesen_kayit_sayisi} / {meta.toplam_kayit_sayisi} veri seti kaydı tarandı
              </span>
              <span aria-hidden="true">·</span>
              <span>{meta.fotograf_eklendi ? 'Fotoğraflı analiz' : 'Metin tabanlı analiz'}</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-forest">
              {capitalizeTr(meta.secilen_bitki)} Ön Değerlendirme Raporu
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 no-print">
            <button
              type="button"
              onClick={handleCopyReport}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-lg border border-sage-border bg-white hover:bg-sage-tint text-xs font-medium text-forest transition-colors whitespace-nowrap cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Kopyalandı' : 'Kopyala'}
            </button>
            <button
              type="button"
              onClick={() => exportReportAsPdf(report, meta, imagePreview)}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-lg border border-forest bg-sage-tint hover:bg-forest hover:text-white text-xs font-semibold text-forest transition-colors whitespace-nowrap cursor-pointer"
            >
              <FileDown className="w-3.5 h-3.5" />
              PDF Raporunu İndir
            </button>
            <button
              type="button"
              onClick={() => exportReportAsPdf(report, meta, imagePreview)}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-lg border border-sage-border bg-white hover:bg-sage-tint text-xs font-medium text-forest transition-colors whitespace-nowrap cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Yazdır
            </button>
            <button
              type="button"
              onClick={onEditForm}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-lg border border-sage-border bg-white hover:bg-sage-tint text-xs font-medium text-forest transition-colors whitespace-nowrap cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Bilgileri Güncelle
            </button>
            <button
              type="button"
              onClick={onNewAnalysis}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-lg bg-forest hover:bg-forest-mid text-xs font-medium text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Yeni Analiz
            </button>
          </div>
        </div>

        <div className="pt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4">
            {imagePreview ? (
              <div className="rounded-xl overflow-hidden border border-sage-border bg-forest-deep aspect-[4/3]">
                <img
                  src={imagePreview}
                  alt={`${capitalizeTr(meta.secilen_bitki)} analiz edilen fotoğraf`}
                  className="w-full h-full object-contain bg-forest-deep"
                />
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-sage-border bg-cream-canvas aspect-[4/3] flex flex-col items-center justify-center p-6 text-center text-xs text-ink-muted">
                <Info className="w-5 h-5 text-forest-mid mb-2" />
                <p className="font-medium text-forest">Fotoğraf yüklenmedi</p>
                <p className="mt-1">Bu değerlendirme yalnızca form yanıtlarınıza göre hazırlandı.</p>
              </div>
            )}
          </div>

          <div className="lg:col-span-8 space-y-5">
            <div>
              <h3 className="text-sm font-semibold text-forest mb-1.5">
                Genel değerlendirme
              </h3>
              <p className="text-sm sm:text-[15px] leading-relaxed text-ink">
                {report.genel_degerlendirme}
              </p>
            </div>

            <div className="pt-4 border-t border-sage-border grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <h3 className="text-sm font-semibold text-forest mb-1.5">
                  Görsel gözlem
                </h3>
                <p className="text-sm leading-relaxed text-ink-muted">
                  {report.gorsel_degerlendirme}
                </p>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-forest mb-1.5">
                  Görselde bitki tespiti
                </h3>
                <p className="text-sm leading-relaxed text-ink-muted">
                  {report.bitki_tespiti}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Qualitative confidence note */}
      <div className="px-4 py-3 rounded-xl bg-sage-tint/70 border border-sage-border flex items-start gap-2.5 text-xs text-forest">
        <Info className="w-4 h-4 shrink-0 mt-0.5" />
        <p>
          Güven düzeyi (Düşük / Orta / Yüksek) yalnızca modelin nitel kanaatini ifade eder; doğrulanmış istatistiksel olasılık veya laboratuvar sonucu değildir.
        </p>
      </div>

      {/* Candidates */}
      {report.adaylar.length > 0 ? (
        <div className="space-y-5">
          <div className="flex items-baseline justify-between">
            <h3 className="text-lg font-semibold text-forest">
              Olası hastalık veya hastalık dışı nedenler ({report.adaylar.length})
            </h3>
            <span className="text-xs text-ink-muted">
              Güçlü kanıttan zayıfa sıralandı
            </span>
          </div>
          {report.adaylar.map((candidate, index) => (
            <CandidateCard key={`${candidate.ad}-${index}`} candidate={candidate} index={index} />
          ))}
        </div>
      ) : (
        <div className="bg-white border border-sage-border rounded-2xl p-8 text-center">
          <HelpCircle className="w-7 h-7 text-forest-mid mx-auto mb-3" />
          <h3 className="text-lg font-semibold text-forest">
            Mevcut bulgularla güvenilir bir aday belirlenemedi
          </h3>
          <p className="text-sm text-ink-muted mt-2 max-w-xl mx-auto">
            Yüklenen görsel veya form yanıtları kesin bir hastalık ya da bakım sorunu eşleştirmek için yeterli olmadı. Daha net bir fotoğraf ekleyebilir ve aşağıdaki ek soruları yanıtlayarak tekrar deneyebilirsiniz.
          </p>
        </div>
      )}

      {/* Follow-up info requests */}
      {report.ek_bilgi_ihtiyaci.length > 0 && (
        <div className="bg-white border border-sage-border rounded-2xl p-6 sm:p-7">
          <h3 className="text-base font-semibold text-forest mb-3">
            Değerlendirmeyi netleştirmek için ek bilgi ihtiyacı
          </h3>
          <ul className="space-y-2 text-sm text-ink">
            {report.ek_bilgi_ihtiyaci.map((question, idx) => (
              <li key={idx} className="flex items-start gap-2.5">
                <span className="font-mono text-xs text-forest-mid mt-0.5 tabular-nums">
                  {String(idx + 1).padStart(2, '0')}.
                </span>
                <span>{question}</span>
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={onEditForm}
            className="no-print mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-sage-border bg-cream-canvas hover:bg-sage-tint text-xs font-medium text-forest transition-colors cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Formu güncelleyip yeniden analiz et
          </button>
        </div>
      )}

      {/* Safety warning */}
      <div className="bg-forest text-white rounded-2xl p-6 sm:p-7">
        <div className="flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-sage-tint shrink-0 mt-0.5" />
          <div className="space-y-1.5 text-sm leading-relaxed">
            <p className="font-semibold">Güvenlik ve Uzman Uyarısı</p>
            <p className="text-sage-tint/95">{report.genel_uyari}</p>
            <p className="text-sage-tint/85 text-xs pt-1">
              AgroScan AI kimyasal ilaç adı, doz veya uygulama takvimi önermez. Kimyasal mücadele gerekebilecek durumlarda yalnızca ruhsatlı ürünün güncel etiketini esas alın ve yetkili bir ziraat mühendisine veya yerel bitki sağlığı uzmanına danışın.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
