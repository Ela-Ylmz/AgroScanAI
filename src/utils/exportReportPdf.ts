import type {
  AnalysisCandidate,
  AnalysisMeta,
  AnalysisReport,
  RiskLevel,
} from '../types';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function capitalizeTr(value: string): string {
  if (!value) return '';
  return value.charAt(0).toLocaleUpperCase('tr-TR') + value.slice(1);
}

function slugifyTurkish(value: string): string {
  const map: Record<string, string> = {
    ç: 'c',
    Ç: 'c',
    ğ: 'g',
    Ğ: 'g',
    ı: 'i',
    İ: 'i',
    ö: 'o',
    Ö: 'o',
    ş: 's',
    Ş: 's',
    ü: 'u',
    Ü: 'u',
  };
  return value
    .split('')
    .map((ch) => map[ch] ?? ch)
    .join('')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function formatDateTr(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso || 'Tarih bilinmiyor';
  try {
    return new Intl.DateTimeFormat('tr-TR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(parsed);
  } catch {
    return iso;
  }
}

function formatFileDate(iso: string): string {
  const parsed = new Date(iso);
  const date = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function buildReportFileBaseName(meta: AnalysisMeta): string {
  const plantSlug = slugifyTurkish(meta.secilen_bitki) || 'bitki';
  const datePart = formatFileDate(meta.analiz_tarihi);
  return `AgroScan-${plantSlug}-${datePart}`;
}

export function buildReportFileName(meta: AnalysisMeta): string {
  return `${buildReportFileBaseName(meta)}.pdf`;
}

function getRiskStyles(risk: RiskLevel): { bg: string; color: string; border: string } {
  switch (risk) {
    case 'Yüksek':
      return { bg: '#fef2f2', color: '#991b1b', border: '#fecaca' };
    case 'Orta':
      return { bg: '#fffbeb', color: '#92400e', border: '#fde68a' };
    case 'Düşük':
      return { bg: '#e9f0e6', color: '#153829', border: '#b7cbb2' };
    default:
      return { bg: '#f1f5f9', color: '#334155', border: '#cbd5e1' };
  }
}

function renderList(items: string[], emptyText: string): string {
  if (!items || items.length === 0) {
    return `<p class="muted">${escapeHtml(emptyText)}</p>`;
  }
  return `<ul>${items.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`;
}

function renderCandidate(candidate: AnalysisCandidate, index: number): string {
  const order = String(index + 1).padStart(2, '0');
  const riskStyle = getRiskStyles(candidate.risk);
  const metaBits = [
    escapeHtml(candidate.tur),
    candidate.etmen_grubu ? escapeHtml(candidate.etmen_grubu) : '',
  ]
    .filter(Boolean)
    .join(' &middot; ');

  const mismatchSection =
    candidate.celiskili_bulgular && candidate.celiskili_bulgular.length > 0
      ? `
        <div class="sub-box warning-box">
          <h4>Dikkat çeken uyumsuzluklar / belirsizlikler</h4>
          ${renderList(candidate.celiskili_bulgular, '')}
        </div>
      `
      : '';

  return `
    <article class="candidate-card">
      <div class="candidate-header">
        <div class="candidate-title-wrap">
          <div class="candidate-meta"><span class="order">${order}.</span> ${metaBits}</div>
          <h3>${escapeHtml(candidate.ad)}</h3>
          ${
            candidate.etmen_bilimsel_ad
              ? `<p class="scientific">${escapeHtml(candidate.etmen_bilimsel_ad)}</p>`
              : ''
          }
        </div>
        <div class="candidate-badges">
          <span class="risk-badge" style="background:${riskStyle.bg};color:${riskStyle.color};border-color:${riskStyle.border};">
            Risk: ${escapeHtml(candidate.risk)}
          </span>
          <span class="confidence-note">Tahmini güven: <strong>${escapeHtml(candidate.guven)}</strong></span>
        </div>
      </div>

      <p class="candidate-desc">${escapeHtml(candidate.aciklama)}</p>

      <div class="fit-grid">
        <div>
          <div class="fit-label">Konukçu uyumu</div>
          <div class="fit-value">${escapeHtml(candidate.konukcu_uyumu)}</div>
        </div>
        <div>
          <div class="fit-label">Mevsim uyumu</div>
          <div class="fit-value">${escapeHtml(candidate.mevsim_uyumu)}</div>
        </div>
        <div>
          <div class="fit-label">Koşul uyumu</div>
          <div class="fit-value">${escapeHtml(candidate.kosul_uyumu)}</div>
        </div>
      </div>

      <div class="two-col">
        <div>
          <h4>Belirti eşleşmesi</h4>
          ${renderList(candidate.belirti_eslesmesi, 'Doğrudan eşleşen belirti listelenmedi.')}
        </div>
        <div>
          <h4>Olası nedenler</h4>
          ${renderList(candidate.olasi_nedenler, 'Ek neden belirtilmedi.')}
        </div>
      </div>

      ${mismatchSection}

      <div class="two-col solutions-row">
        <div>
          <h4>Koruyucu önlemler</h4>
          ${renderList(candidate.onleme, 'Ek önlem belirtilmedi.')}
        </div>
        <div>
          <h4>Önerilen bakım ve çözümler</h4>
          ${renderList(candidate.mudahale, 'Ek müdahale önerisi belirtilmedi.')}
        </div>
      </div>
    </article>
  `;
}

function buildReportHtml(
  report: AnalysisReport,
  meta: AnalysisMeta,
  imagePreview: string | null,
  fileBaseName: string
): string {
  const safeImage =
    imagePreview && /^data:image\/(jpeg|jpg|png|webp);base64,/i.test(imagePreview)
      ? imagePreview
      : null;
  const plantLabel = capitalizeTr(meta.secilen_bitki);
  const dateLabel = formatDateTr(meta.analiz_tarihi);

  const candidatesHtml =
    report.adaylar.length > 0
      ? `
        <section class="section">
          <div class="section-heading">
            <h2>Tespit Edilen Olası Hastalık veya Sorunlar (${report.adaylar.length})</h2>
            <span>Güçlü kanıttan zayıfa sıralandı</span>
          </div>
          ${report.adaylar.map((c, idx) => renderCandidate(c, idx)).join('')}
        </section>
      `
      : `
        <section class="section empty-box">
          <h2>Mevcut bulgularla güvenilir bir aday belirlenemedi</h2>
          <p>Görsel veya form yanıtları kesin bir hastalık ya da bakım sorunu eşleştirmek için yeterli olmadı.</p>
        </section>
      `;

  const extraInfoHtml =
    report.ek_bilgi_ihtiyaci.length > 0
      ? `
        <section class="section card">
          <h3>Değerlendirmeyi Netleştirmek İçin Ek Bilgi İhtiyacı</h3>
          <ol class="numbered-list">
            ${report.ek_bilgi_ihtiyaci.map((q) => `<li>${escapeHtml(q)}</li>`).join('')}
          </ol>
        </section>
      `
      : '';

  return `<!doctype html>
<html lang="tr">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(fileBaseName)}</title>
  <style>
    @page {
      size: A4;
      margin: 14mm 14mm 16mm 14mm;
    }

    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }

    html, body {
      margin: 0;
      padding: 0;
      background: #ffffff;
      color: #17241d;
      font-family: "Segoe UI", "Inter", "Liberation Sans", "DejaVu Sans", Arial, sans-serif;
      font-size: 10.5pt;
      line-height: 1.48;
    }

    .report-shell {
      width: 100%;
    }

    .report-header {
      background: #153829;
      color: #ffffff;
      border-radius: 10px;
      padding: 18px 22px;
      margin-bottom: 14px;
    }

    .brand-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      font-size: 8.5pt;
      color: #d7e5d2;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      margin-bottom: 6px;
    }

    .report-header h1 {
      margin: 0;
      font-size: 18pt;
      line-height: 1.2;
      font-weight: 700;
      color: #ffffff;
    }

    .meta-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 10px;
      margin-top: 14px;
      padding-top: 12px;
      border-top: 1px solid rgba(255, 255, 255, 0.2);
    }

    .meta-item .label {
      font-size: 7.5pt;
      color: #c8dbc2;
      text-transform: uppercase;
      letter-spacing: 0.03em;
    }

    .meta-item .value {
      font-size: 9.2pt;
      font-weight: 600;
      color: #ffffff;
      margin-top: 2px;
    }

    .card {
      border: 1px solid #d2dcce;
      border-radius: 10px;
      padding: 14px 16px;
      margin-bottom: 12px;
      background: #ffffff;
      break-inside: avoid;
      page-break-inside: avoid;
    }

    .summary-layout {
      display: grid;
      grid-template-columns: ${safeImage ? '170px 1fr' : '1fr'};
      gap: 16px;
      align-items: start;
    }

    .photo-box {
      border: 1px solid #d2dcce;
      border-radius: 8px;
      overflow: hidden;
      background: #f6f4ec;
    }

    .photo-box img {
      display: block;
      width: 100%;
      height: 130px;
      object-fit: cover;
    }

    .photo-caption {
      font-size: 7.5pt;
      color: #506157;
      padding: 4px 8px;
      text-align: center;
      border-top: 1px solid #d2dcce;
    }

    h2 {
      margin: 0;
      font-size: 12.5pt;
      color: #153829;
    }

    h3 {
      margin: 0 0 6px 0;
      font-size: 11pt;
      color: #153829;
    }

    h4 {
      margin: 0 0 5px 0;
      font-size: 9pt;
      color: #153829;
      text-transform: uppercase;
      letter-spacing: 0.02em;
    }

    p {
      margin: 0;
    }

    .muted {
      color: #506157;
      font-size: 9pt;
    }

    .obs-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
      margin-top: 10px;
      padding-top: 10px;
      border-top: 1px solid #e3eae0;
      font-size: 9.2pt;
    }

    .note-strip {
      background: #e9f0e6;
      border: 1px solid #d2dcce;
      color: #153829;
      border-radius: 8px;
      padding: 8px 12px;
      font-size: 8.5pt;
      margin-bottom: 14px;
      break-inside: avoid;
      page-break-inside: avoid;
    }

    .section {
      margin-bottom: 14px;
    }

    .section-heading {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      gap: 12px;
      margin-bottom: 8px;
    }

    .section-heading span {
      font-size: 8.5pt;
      color: #506157;
    }

    .candidate-card {
      border: 1px solid #d2dcce;
      border-radius: 10px;
      padding: 14px 16px;
      margin-bottom: 12px;
      background: #ffffff;
      break-inside: avoid;
      page-break-inside: avoid;
    }

    .candidate-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 14px;
      padding-bottom: 10px;
      border-bottom: 1px solid #e3eae0;
    }

    .candidate-title-wrap h3 {
      font-size: 13pt;
      margin: 2px 0;
    }

    .candidate-meta {
      font-size: 8.5pt;
      color: #506157;
    }

    .order {
      color: #153829;
      font-weight: 700;
      margin-right: 4px;
    }

    .scientific {
      font-size: 8.5pt;
      font-style: italic;
      color: #506157;
    }

    .candidate-badges {
      text-align: right;
      flex-shrink: 0;
    }

    .risk-badge {
      display: inline-block;
      border: 1px solid #d2dcce;
      border-radius: 6px;
      padding: 4px 9px;
      font-size: 8.5pt;
      font-weight: 700;
      white-space: nowrap;
    }

    .confidence-note {
      display: block;
      margin-top: 5px;
      font-size: 8pt;
      color: #506157;
      white-space: nowrap;
    }

    .candidate-desc {
      margin-top: 10px;
      font-size: 9.6pt;
    }

    .fit-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 10px;
      margin-top: 10px;
      padding: 9px 10px;
      background: #f6f4ec;
      border-radius: 7px;
      font-size: 8.4pt;
    }

    .fit-label {
      font-weight: 700;
      color: #153829;
      margin-bottom: 2px;
    }

    .fit-value {
      color: #36453c;
    }

    .two-col {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 14px;
      margin-top: 12px;
      font-size: 9pt;
    }

    .solutions-row {
      padding-top: 10px;
      border-top: 1px solid #e3eae0;
    }

    .sub-box {
      margin-top: 10px;
      padding: 9px 11px;
      border-radius: 7px;
      font-size: 8.8pt;
    }

    .warning-box {
      background: #fffbeb;
      border: 1px solid #fde68a;
    }

    .warning-box h4 {
      color: #92400e;
    }

    ul, ol {
      margin: 0;
      padding-left: 16px;
    }

    li {
      margin-bottom: 3px;
    }

    .empty-box {
      border: 1px dashed #b7cbb2;
      border-radius: 10px;
      padding: 16px;
      text-align: center;
      background: #faf9f5;
      font-size: 9.5pt;
    }

    .disclaimer {
      background: #f6f4ec;
      border: 1px solid #d2dcce;
      border-left: 4px solid #153829;
      border-radius: 8px;
      padding: 12px 14px;
      font-size: 8.5pt;
      color: #17241d;
      break-inside: avoid;
      page-break-inside: avoid;
    }

    .disclaimer strong {
      display: block;
      color: #153829;
      margin-bottom: 4px;
      font-size: 9pt;
    }

    .disclaimer .sub {
      color: #506157;
      margin-top: 4px;
      font-size: 8pt;
    }

    .report-footer {
      margin-top: 12px;
      padding-top: 8px;
      border-top: 1px solid #d2dcce;
      display: flex;
      justify-content: space-between;
      font-size: 7.8pt;
      color: #506157;
    }
  </style>
</head>
<body>
  <main class="report-shell">
    <header class="report-header">
      <div class="brand-row">
        <span>AgroScan AI &middot; Bitkini Tanı, Sağlığını Koru</span>
        <span>Ön Değerlendirme Raporu</span>
      </div>
      <h1>${escapeHtml(plantLabel)} Analiz Raporu</h1>
      <div class="meta-grid">
        <div class="meta-item">
          <div class="label">Bitki Türü</div>
          <div class="value">${escapeHtml(plantLabel)}</div>
        </div>
        <div class="meta-item">
          <div class="label">Analiz Tarihi</div>
          <div class="value">${escapeHtml(dateLabel)}</div>
        </div>
        <div class="meta-item">
          <div class="label">Veri Seti Taraması</div>
          <div class="value">${meta.eslesen_kayit_sayisi} / ${meta.toplam_kayit_sayisi} kayıt</div>
        </div>
        <div class="meta-item">
          <div class="label">Analiz Türü</div>
          <div class="value">${meta.fotograf_eklendi ? 'Fotoğraflı analiz' : 'Metin tabanlı'}</div>
        </div>
      </div>
    </header>

    <section class="card">
      <div class="summary-layout">
        ${
          safeImage
            ? `
              <figure class="photo-box" style="margin:0;">
                <img src="${safeImage}" alt="${escapeHtml(plantLabel)} analiz fotoğrafı" />
                <figcaption class="photo-caption">Analiz edilen fotoğraf</figcaption>
              </figure>
            `
            : ''
        }
        <div>
          <h3>Genel Değerlendirme</h3>
          <p style="font-size:9.6pt;">${escapeHtml(report.genel_degerlendirme)}</p>
          <div class="obs-grid">
            <div>
              <h4>Görsel Gözlem</h4>
              <p class="muted">${escapeHtml(report.gorsel_degerlendirme)}</p>
            </div>
            <div>
              <h4>Görselde Bitki Tespiti</h4>
              <p class="muted">${escapeHtml(report.bitki_tespiti)}</p>
            </div>
          </div>
        </div>
      </div>
    </section>

    <div class="note-strip">
      <strong>Not:</strong> Güven düzeyi (Düşük / Orta / Yüksek) yalnızca modelin nitel kanaatini ifade eder; doğrulanmış laboratuvar istatistiği değildir.
    </div>

    ${candidatesHtml}
    ${extraInfoHtml}

    <section class="disclaimer">
      <strong>Güvenlik ve Uzman Uyarısı</strong>
      <p>${escapeHtml(report.genel_uyari)}</p>
      <p class="sub">
        AgroScan AI kimyasal ilaç adı, doz veya uygulama takvimi önermez. Kimyasal mücadele gerekebilecek durumlarda yalnızca ruhsatlı ürünün güncel etiketini esas alın ve yetkili bir ziraat mühendisine veya yerel bitki sağlığı uzmanına danışın.
      </p>
    </section>

    <footer class="report-footer">
      <span>Dosya: ${escapeHtml(fileBaseName)}.pdf</span>
      <span>AgroScan AI &middot; ${escapeHtml(dateLabel)}</span>
    </footer>
  </main>
</body>
</html>`;
}

export function exportReportAsPdf(
  report: AnalysisReport,
  meta: AnalysisMeta,
  imagePreview: string | null
): void {
  const fileBaseName = buildReportFileBaseName(meta);
  const html = buildReportHtml(report, meta, imagePreview, fileBaseName);

  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.style.visibility = 'hidden';

  const originalTitle = document.title;
  let cleanedUp = false;

  const cleanup = () => {
    if (cleanedUp) return;
    cleanedUp = true;
    document.title = originalTitle;
    if (iframe.parentNode) {
      iframe.parentNode.removeChild(iframe);
    }
  };

  iframe.onload = () => {
    const win = iframe.contentWindow;
    const doc = iframe.contentDocument;
    if (!win || !doc) {
      cleanup();
      window.print();
      return;
    }

    const triggerPrint = () => {
      document.title = fileBaseName;
      win.addEventListener('afterprint', cleanup, { once: true });
      window.setTimeout(cleanup, 60_000);
      win.focus();
      win.print();
    };

    const images = Array.from(doc.images);
    if (images.length === 0) {
      triggerPrint();
      return;
    }

    Promise.all(
      images.map((img) =>
        img.complete
          ? Promise.resolve()
          : new Promise<void>((resolve) => {
              img.addEventListener('load', () => resolve(), { once: true });
              img.addEventListener('error', () => resolve(), { once: true });
            })
      )
    ).then(() => {
      window.setTimeout(triggerPrint, 80);
    });
  };

  iframe.srcdoc = html;
  document.body.appendChild(iframe);
}
