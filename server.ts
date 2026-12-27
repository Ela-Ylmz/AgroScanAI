import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, MediaResolution } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const GEMINI_MODEL = process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite';
const GEMINI_FALLBACK_MODEL = process.env.GEMINI_FALLBACK_MODEL?.trim() || 'gemini-3.1-flash-lite';
const GEMINI_PRIMARY_TIMEOUT_MS = 18_000;
const GEMINI_FALLBACK_TIMEOUT_MS = 25_000;
const GEMINI_MAX_OUTPUT_TOKENS = 1500;
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png']);
const VALID_PLANTS = new Set(['domates', 'salatalık', 'biber', 'patates', 'havuç']);
const VALID_REGIONS = new Set(['yaprak', 'gövde', 'kök', 'meyve']);
const VALID_SYMPTOMS = new Set([
  'sararma',
  'kahverengi lekeler',
  'beyaz tabaka',
  'solma',
  'çürüme',
  'delikler',
  'yaprak kıvrılması',
]);
const VALID_SEASONS = new Set(['İlkbahar', 'Yaz', 'Sonbahar', 'Kış']);
const VALID_ENVIRONMENTS = new Set(['sera', 'açık tarla', 'saksı']);

interface RawDiseaseRecord {
  id: number;
  hastalik: string;
  konukcu_bitkiler: string;
  etmen_grubu: string;
  etmen_bilimsel_ad: string;
  belirti_ozeti: string;
  onleme_mucadele: string;
  mevsim_donem: string;
  destekleyen_kosullar: string;
  yorum_notu: string;
  [key: string]: unknown;
}

interface NormalizedDisease {
  id: number;
  hastalik: string;
  konukcu_bitkiler: string;
  etmen_grubu: string;
  etmen_bilimsel_ad: string;
  belirti_ozeti: string;
  bulasma_yayilma: string;
  onleme_mucadele: string;
  mevsim_donem: string;
  destekleyen_kosullar: string;
  yorum_notu: string;
}

interface MatchedDisease extends NormalizedDisease {
  eslesme_tipi: 'Doğrudan konukçu' | 'Genel konukçu';
}

function normalizeTurkish(value: string): string {
  return value
    .normalize('NFC')
    .toLocaleLowerCase('tr-TR')
    .replace(/\u0327/g, '')
    .trim();
}

function extractBulasma(record: RawDiseaseRecord): string {
  for (const key of Object.keys(record)) {
    const cleanKey = key.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    if (cleanKey.includes('bulasma') || cleanKey.includes('yayilma')) {
      const v = record[key];
      return typeof v === 'string' ? v : '';
    }
  }
  return '';
}

const datasetPath = path.join(
  __dirname,
  'public',
  'assets',
  'aistudio',
  'AgroScanAI_Hastalik_Verisi_50_65123a65.json'
);
const promptPath = path.join(
  __dirname,
  'public',
  'assets',
  'aistudio',
  'AgroScanAI_Gemini_Analiz_Promptu_676ce01d.md'
);

let diseases: NormalizedDisease[] = [];
let systemInstruction = '';

try {
  const rawJson = fs.readFileSync(datasetPath, 'utf-8');
  const parsed = JSON.parse(rawJson) as RawDiseaseRecord[];
  diseases = parsed.map((item) => ({
    id: item.id,
    hastalik: item.hastalik || '',
    konukcu_bitkiler: item.konukcu_bitkiler || '',
    etmen_grubu: item.etmen_grubu || '',
    etmen_bilimsel_ad: item.etmen_bilimsel_ad || '',
    belirti_ozeti: item.belirti_ozeti || '',
    bulasma_yayilma: extractBulasma(item),
    onleme_mucadele: item.onleme_mucadele || '',
    mevsim_donem: item.mevsim_donem || '',
    destekleyen_kosullar: item.destekleyen_kosullar || '',
    yorum_notu: item.yorum_notu || '',
  }));
} catch (err) {
  console.error('Hastalık veri seti yüklenemedi:', err);
}

function buildCompactSystemInstruction(rawPrompt: string): string {
  const trimmed = rawPrompt.trim();
  const conciseOutputSection = [
    '## 5. Çıktı biçimi ve uzunluk',
    '- Yalnızca istekte verilen JSON şemasına uygun geçerli Türkçe JSON döndür (Markdown kod çiti veya ek metin ekleme).',
    '- Yanıtları kısa, öz ve bilgi yoğun tut: her açıklama alanı en fazla 1-2 cümle, her liste alanı en fazla 3 kısa madde olsun.',
    '- Aday yoksa `adaylar: []` döndür. Bilgi yetersizse `ek_bilgi_ihtiyaci` alanında kısa sorular sor.',
    '- `genel_uyari`: "Bu sonuç yapay zekâ destekli ön değerlendirmedir; kesin teşhis değildir."',
  ].join('\n');

  if (/## 5\. Çıktı biçimi[\s\S]*$/m.test(trimmed)) {
    return trimmed.replace(/## 5\. Çıktı biçimi[\s\S]*$/m, conciseOutputSection);
  }
  return `${trimmed}\n\n${conciseOutputSection}`;
}

function formatRecordsForPrompt(records: MatchedDisease[]): string {
  const compact = records.map((r) => ({
    h: r.hastalik,
    k: r.konukcu_bitkiler,
    g: r.etmen_grubu,
    b: r.belirti_ozeti,
    m: r.mevsim_donem,
    o: r.destekleyen_kosullar,
    p: r.onleme_mucadele,
  }));
  return JSON.stringify(compact);
}

try {
  systemInstruction = buildCompactSystemInstruction(fs.readFileSync(promptPath, 'utf-8'));
} catch (err) {
  console.error('Gemini analiz talimatı yüklenemedi:', err);
}

const PLANT_DIRECT_TERMS: Record<string, string[]> = {
  domates: ['domates'],
  'salatalık': ['hıyar', 'salatalık'],
  biber: ['biber'],
  patates: ['patates'],
  'havuç': ['havuç'],
};

const PLANT_BROAD_TERMS: Record<string, string[]> = {
  domates: ['birçok sebze', 'sebzeler', 'çok sayıda tür'],
  'salatalık': ['kabakgiller', 'birçok sebze', 'sebzeler', 'çok sayıda tür'],
  biber: ['birçok sebze', 'sebzeler', 'çok sayıda tür'],
  patates: ['birçok sebze', 'sebzeler', 'çok sayıda tür'],
  'havuç': ['birçok sebze', 'sebzeler', 'çok sayıda tür'],
};

function matchDiseasesForPlant(plant: string): MatchedDisease[] {
  const key = normalizeTurkish(plant);
  const directTerms = PLANT_DIRECT_TERMS[key] || [key];
  const broadTerms = PLANT_BROAD_TERMS[key] || [];

  const directMatches: MatchedDisease[] = [];
  const broadMatches: MatchedDisease[] = [];

  for (const record of diseases) {
    const hosts = normalizeTurkish(record.konukcu_bitkiler);
    if (directTerms.some((term) => hosts.includes(normalizeTurkish(term)))) {
      directMatches.push({ ...record, eslesme_tipi: 'Doğrudan konukçu' });
    } else if (broadTerms.some((term) => hosts.includes(normalizeTurkish(term)))) {
      broadMatches.push({ ...record, eslesme_tipi: 'Genel konukçu' });
    }
  }

  return [...directMatches, ...broadMatches];
}

const ANALYSIS_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    gorsel_degerlendirme: {
      type: 'string',
      description: 'Fotoğrafta doğrudan gözlenen bulgular ve görüntü yeterliliği',
    },
    bitki_tespiti: {
      type: 'string',
      description: 'Görselde görülen bitki veya belirlenemedi',
    },
    genel_degerlendirme: {
      type: 'string',
      description: 'Kısa ve ihtiyatlı ön değerlendirme özeti',
    },
    adaylar: {
      type: 'array',
      description: 'En fazla 3 olası hastalık veya hastalık dışı neden',
      items: {
        type: 'object',
        properties: {
          ad: { type: 'string' },
          tur: {
            type: 'string',
            enum: [
              'Hastalık',
              'Sulama sorunu',
              'Besin sorunu',
              'Çevresel stres',
              'Fiziksel zarar',
              'Diğer',
            ],
          },
          etmen_grubu: { type: 'string' },
          etmen_bilimsel_ad: { type: 'string' },
          konukcu_uyumu: { type: 'string' },
          mevsim_uyumu: { type: 'string' },
          kosul_uyumu: { type: 'string' },
          aciklama: { type: 'string' },
          belirti_eslesmesi: {
            type: 'array',
            items: { type: 'string' },
          },
          olasi_nedenler: {
            type: 'array',
            items: { type: 'string' },
          },
          celiskili_bulgular: {
            type: 'array',
            items: { type: 'string' },
          },
          risk: {
            type: 'string',
            enum: ['Düşük', 'Orta', 'Yüksek', 'Belirsiz'],
          },
          guven: {
            type: 'string',
            enum: ['Düşük', 'Orta', 'Yüksek'],
          },
          onleme: {
            type: 'array',
            items: { type: 'string' },
          },
          mudahale: {
            type: 'array',
            items: { type: 'string' },
          },
        },
        required: [
          'ad',
          'tur',
          'etmen_grubu',
          'etmen_bilimsel_ad',
          'konukcu_uyumu',
          'mevsim_uyumu',
          'kosul_uyumu',
          'aciklama',
          'belirti_eslesmesi',
          'olasi_nedenler',
          'celiskili_bulgular',
          'risk',
          'guven',
          'onleme',
          'mudahale',
        ],
      },
    },
    ek_bilgi_ihtiyaci: {
      type: 'array',
      items: { type: 'string' },
    },
    genel_uyari: { type: 'string' },
  },
  required: [
    'gorsel_degerlendirme',
    'bitki_tespiti',
    'genel_degerlendirme',
    'adaylar',
    'ek_bilgi_ihtiyaci',
    'genel_uyari',
  ],
};

function sanitizeStringArray(val: unknown): string[] {
  if (!Array.isArray(val)) return [];
  return val.filter((x): x is string => typeof x === 'string' && x.trim().length > 0).map((s) => s.trim());
}

function parseJsonResponse(rawText: string): Record<string, unknown> {
  const cleaned = rawText
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  const parsed = JSON.parse(cleaned) as unknown;
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Model yanıtı beklenen JSON nesne biçiminde değil.');
  }
  return parsed as Record<string, unknown>;
}

function formatErrorForClient(err: unknown): { status: number; error: string; details?: string; code?: string } {
  const rawMessage = err instanceof Error ? err.message : String(err);
  const statusMaybe =
    typeof err === 'object' && err !== null && 'status' in err && typeof (err as { status: unknown }).status === 'number'
      ? (err as { status: number }).status
      : 0;

  if (
    statusMaybe === 403 ||
    rawMessage.includes('PERMISSION_DENIED') ||
    rawMessage.includes('API_KEY_INVALID') ||
    rawMessage.includes('API key not valid')
  ) {
    return {
      status: 403,
      code: 'API_KEY_ERROR',
      error: 'Gemini API anahtarı geçersiz veya yetkisiz.',
      details: 'Sunucu tarafındaki GEMINI_API_KEY yapılandırmasını Settings > Secrets panelinden kontrol edin.',
    };
  }

  if (statusMaybe === 429 || rawMessage.includes('RESOURCE_EXHAUSTED') || rawMessage.toLowerCase().includes('quota')) {
    return {
      status: 429,
      code: 'QUOTA_EXCEEDED',
      error: 'Gemini API kullanım kotası aşıldı veya hız sınırına ulaşıldı.',
      details: 'Bir süre bekleyip tekrar deneyin veya Settings > Secrets panelinden uygun kota planlı bir anahtar seçin.',
    };
  }

  if (statusMaybe === 404 || rawMessage.includes('NOT_FOUND')) {
    return {
      status: 502,
      code: 'MODEL_NOT_FOUND',
      error: 'Yapay zekâ modeline şu anda ulaşılamıyor.',
      details: rawMessage,
    };
  }

  if (
    statusMaybe === 504 ||
    (err instanceof Error && err.name === 'AbortError') ||
    rawMessage.toLowerCase().includes('aborted') ||
    rawMessage.includes('ETIMEDOUT')
  ) {
    return {
      status: 504,
      code: 'TIMEOUT',
      error: 'Gemini analiz isteği zaman aşımına uğradı.',
      details: 'Bağlantı veya model yanıt süresi uzadı. Lütfen birkaç saniye sonra tekrar deneyin.',
    };
  }

  if (rawMessage.includes('fetch failed') || rawMessage.includes('ECONNREFUSED')) {
    return {
      status: 503,
      code: 'NETWORK_ERROR',
      error: 'Gemini API sunucusuna bağlanılamadı.',
      details: 'İnternet bağlantısını ve sunucu erişimini kontrol ederek yeniden deneyin.',
    };
  }

  return {
    status: 500,
    code: 'ANALYSIS_ERROR',
    error: 'Analiz sırasında beklenmeyen bir sunucu hatası oluştu.',
    details: rawMessage,
  };
}

let cachedAiClient: GoogleGenAI | null = null;
let cachedAiKey = '';

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  if (cachedAiClient && cachedAiKey === apiKey) return cachedAiClient;
  cachedAiClient = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
  cachedAiKey = apiKey;
  return cachedAiClient;
}

type GeminiContentPart = string | { inlineData: { mimeType: string; data: string } };

async function callGeminiWithRetry(ai: GoogleGenAI, contents: GeminiContentPart[], hasImage: boolean) {
  const modelsToTry =
    GEMINI_FALLBACK_MODEL && GEMINI_FALLBACK_MODEL !== GEMINI_MODEL
      ? [GEMINI_MODEL, GEMINI_FALLBACK_MODEL]
      : [GEMINI_MODEL];

  let lastError: unknown;
  for (let attempt = 0; attempt < modelsToTry.length; attempt++) {
    const modelName = modelsToTry[attempt];
    const timeoutMs = attempt === 0 ? GEMINI_PRIMARY_TIMEOUT_MS : GEMINI_FALLBACK_TIMEOUT_MS;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await ai.models.generateContent({
        model: modelName,
        contents,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseJsonSchema: ANALYSIS_RESPONSE_SCHEMA,
          maxOutputTokens: GEMINI_MAX_OUTPUT_TOKENS,
          ...(hasImage ? { mediaResolution: MediaResolution.MEDIA_RESOLUTION_MEDIUM } : {}),
          abortSignal: controller.signal,
        },
      });
      return { response, modelUsed: modelName, attempts: attempt + 1 };
    } catch (err) {
      lastError = err;
      const status =
        typeof err === 'object' &&
        err !== null &&
        'status' in err &&
        typeof (err as { status: unknown }).status === 'number'
          ? (err as { status: number }).status
          : 0;
      const msg = err instanceof Error ? err.message : String(err);
      const isNonRetryableClientError = status >= 400 && status < 500;
      const isTransient =
        !isNonRetryableClientError &&
        (status === 502 ||
          status === 503 ||
          status === 504 ||
          (err instanceof Error && err.name === 'AbortError') ||
          msg.toLowerCase().includes('aborted') ||
          msg.includes('503') ||
          msg.includes('UNAVAILABLE') ||
          msg.includes('ECONNRESET') ||
          msg.includes('ETIMEDOUT') ||
          msg.includes('fetch failed'));
      if (isTransient && attempt < modelsToTry.length - 1) {
        await new Promise((resolve) => setTimeout(resolve, 200));
        continue;
      }
      throw err;
    } finally {
      clearTimeout(timeoutId);
    }
  }
  throw lastError;
}

const app = express();
app.use(express.json({ limit: '15mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    diseaseCount: diseases.length,
    promptLoaded: systemInstruction.length > 0,
  });
});

app.get('/api/diseases', (req, res) => {
  const plantQuery = typeof req.query.plant === 'string' ? normalizeTurkish(req.query.plant) : '';
  const groupQuery = typeof req.query.group === 'string' ? normalizeTurkish(req.query.group) : '';
  const searchQuery = typeof req.query.q === 'string' ? normalizeTurkish(req.query.q) : '';

  let filtered = diseases;

  if (plantQuery && plantQuery !== 'tümü' && plantQuery !== 'tumu') {
    if (plantQuery === 'diğer' || plantQuery === 'diger') {
      const mainTerms = ['domates', 'hıyar', 'salatalık', 'biber', 'patates', 'havuç'];
      filtered = filtered.filter((d) => {
        const hostNorm = normalizeTurkish(d.konukcu_bitkiler);
        return !mainTerms.some((t) => hostNorm.includes(normalizeTurkish(t)));
      });
    } else {
      const matchedIds = new Set(matchDiseasesForPlant(plantQuery).map((d) => d.id));
      filtered = filtered.filter((d) => matchedIds.has(d.id));
    }
  }

  if (groupQuery && groupQuery !== 'tümü' && groupQuery !== 'tumu') {
    filtered = filtered.filter((d) => normalizeTurkish(d.etmen_grubu).includes(groupQuery));
  }

  if (searchQuery) {
    filtered = filtered.filter((d) => {
      const haystack = normalizeTurkish(
        `${d.hastalik} ${d.konukcu_bitkiler} ${d.etmen_grubu} ${d.etmen_bilimsel_ad} ${d.belirti_ozeti}`
      );
      return haystack.includes(searchQuery);
    });
  }

  res.json({
    total: diseases.length,
    count: filtered.length,
    items: filtered,
  });
});

app.post('/api/analyze', async (req, res) => {
  const totalStart = performance.now();
  try {
    const body = req.body as Record<string, unknown> | undefined;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Geçersiz istek gövdesi gönderildi.' });
      return;
    }

    const bitkiTuru = typeof body.bitkiTuru === 'string' ? body.bitkiTuru.trim() : '';
    const bolgeler = sanitizeStringArray(body.bolgeler).filter((r) => VALID_REGIONS.has(r));
    const belirtiler = sanitizeStringArray(body.belirtiler).filter((s) => VALID_SYMPTOMS.has(s));
    const mevsim = typeof body.mevsim === 'string' ? body.mevsim.trim() : '';
    const sulama = typeof body.sulama === 'string' ? body.sulama.trim() : '';
    const ortam = typeof body.ortam === 'string' ? body.ortam.trim() : '';
    const sicaklik = typeof body.sicaklik === 'string' ? body.sicaklik.trim().slice(0, 80) : '';
    const nem = typeof body.nem === 'string' ? body.nem.trim().slice(0, 80) : '';
    const yagis = typeof body.yagis === 'string' ? body.yagis.trim().slice(0, 120) : '';
    const ekNot = typeof body.ekNot === 'string' ? body.ekNot.trim().slice(0, 1000) : '';

    const imageBase64Raw = typeof body.imageBase64 === 'string' ? body.imageBase64.trim() : '';
    const imageMimeRaw = typeof body.imageMimeType === 'string' ? body.imageMimeType.trim().toLowerCase() : '';

    if (!VALID_PLANTS.has(bitkiTuru)) {
      res.status(400).json({ error: 'Lütfen geçerli bir bitki türü seçin (domates, salatalık, biber, patates, havuç).' });
      return;
    }
    if (bolgeler.length === 0) {
      res.status(400).json({ error: 'Lütfen en az bir sorunlu bitki bölgesi seçin.' });
      return;
    }
    if (!VALID_SEASONS.has(mevsim)) {
      res.status(400).json({ error: 'Lütfen geçerli bir mevsim seçin.' });
      return;
    }
    if (!sulama) {
      res.status(400).json({ error: 'Lütfen sulama sıklığını belirtin.' });
      return;
    }
    if (!VALID_ENVIRONMENTS.has(ortam)) {
      res.status(400).json({ error: 'Lütfen geçerli bir yetiştirme ortamı seçin (sera, açık tarla, saksı).' });
      return;
    }

    let cleanBase64 = '';
    let normalizedMime = '';
    if (imageBase64Raw) {
      if (!ALLOWED_MIME_TYPES.has(imageMimeRaw)) {
        res.status(400).json({ error: 'Yalnızca JPG, JPEG veya PNG biçiminde fotoğraf yüklenebilir.' });
        return;
      }
      normalizedMime = imageMimeRaw === 'image/jpg' ? 'image/jpeg' : imageMimeRaw;
      cleanBase64 = imageBase64Raw.includes(',')
        ? imageBase64Raw.slice(imageBase64Raw.indexOf(',') + 1)
        : imageBase64Raw;
      const estimatedBytes = Math.floor((cleanBase64.length * 3) / 4);
      if (estimatedBytes <= 0) {
        res.status(400).json({ error: 'Yüklenen fotoğraf verisi okunamadı.' });
        return;
      }
      if (estimatedBytes > MAX_IMAGE_BYTES) {
        res.status(400).json({ error: 'Fotoğraf boyutu çok büyük. Lütfen 8 MB altında bir JPG veya PNG yükleyin.' });
        return;
      }
    }

    if (belirtiler.length === 0 && !cleanBase64) {
      res.status(400).json({
        error: 'Anlamlı bir ön değerlendirme için en az bir belirti seçin veya bir bitki fotoğrafı yükleyin.',
      });
      return;
    }

    if (!systemInstruction || diseases.length === 0) {
      res.status(500).json({
        error: 'Sunucudaki referans hastalık veri seti veya analiz talimatı yüklenemedi.',
      });
      return;
    }

    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        code: 'MISSING_API_KEY',
        error: 'Sunucuda GEMINI_API_KEY tanımlı değil.',
        details: 'Gerçek yapay zekâ analizi yapılabilmesi için Settings > Secrets panelinde GEMINI_API_KEY yapılandırılmalıdır. Sahte sonuç üretilmez.',
      });
      return;
    }

    const matchedRecords = matchDiseasesForPlant(bitkiTuru);
    const formParts = [
      `${bitkiTuru}${bitkiTuru === 'salatalık' ? ' (hıyar/kabakgiller)' : ''}`,
      bolgeler.join(', '),
      belirtiler.length > 0 ? belirtiler.join(', ') : 'Belirti seçilmedi',
      mevsim,
      sulama,
      ortam,
      sicaklik || 'Sıcaklık belirtilmedi',
      nem || 'Nem belirtilmedi',
      yagis || 'Yağış belirtilmedi',
      `Not: ${ekNot || 'Yok'}`,
      cleanBase64 ? 'Foto: Eklendi.' : 'Foto: Yok (gorsel_degerlendirme alanında fotoğraf yüklenmediğini belirt).',
    ];

    const promptText = [
      `FORM: ${formParts.join(' | ')}`,
      `KAYITLAR (${diseases.length} içinde ${matchedRecords.length}; h=hastalik, k=konukcu, g=grup, b=belirti, m=mevsim, o=kosullar, p=onlem; mevsim/koşul genel eğilimdir):`,
      matchedRecords.length > 0
        ? formatRecordsForPrompt(matchedRecords)
        : '[] (Seçilen bitki türüyle eşleşen veri seti kaydı bulunamadı.)',
    ].join('\n');

    const contents: GeminiContentPart[] = [];
    if (cleanBase64 && normalizedMime) {
      contents.push({
        inlineData: {
          mimeType: normalizedMime,
          data: cleanBase64,
        },
      });
    }
    contents.push(promptText);

    const geminiStart = performance.now();
    const { response, modelUsed, attempts } = await callGeminiWithRetry(ai, contents, Boolean(cleanBase64));
    const geminiMs = performance.now() - geminiStart;
    const parseStart = performance.now();
    const outputText = response.text?.trim();

    if (!outputText) {
      res.status(502).json({
        error: 'Yapay zekâ modelinden boş yanıt döndü.',
        details: 'Lütfen fotoğrafı ve form bilgilerini kontrol ederek yeniden deneyin.',
      });
      return;
    }

    let parsed: Record<string, unknown>;
    try {
      parsed = parseJsonResponse(outputText);
    } catch {
      res.status(502).json({
        error: 'Yapay zekâ yanıtı geçerli JSON biçiminde ayrıştırılamadı.',
        details: 'Tekrar analiz etmeyi deneyebilirsiniz.',
      });
      return;
    }

    const allowedTypes = new Set([
      'Hastalık',
      'Sulama sorunu',
      'Besin sorunu',
      'Çevresel stres',
      'Fiziksel zarar',
      'Diğer',
    ]);
    const allowedRisks = new Set(['Düşük', 'Orta', 'Yüksek', 'Belirsiz']);
    const allowedConfidence = new Set(['Düşük', 'Orta', 'Yüksek']);

    const rawCandidates = Array.isArray(parsed.adaylar) ? parsed.adaylar.slice(0, 3) : [];
    const safeCandidates = rawCandidates
      .filter((c): c is Record<string, unknown> => Boolean(c && typeof c === 'object'))
      .map((c) => {
        const tur = typeof c.tur === 'string' && allowedTypes.has(c.tur) ? c.tur : 'Diğer';
        const risk = typeof c.risk === 'string' && allowedRisks.has(c.risk) ? c.risk : 'Belirsiz';
        const guven = typeof c.guven === 'string' && allowedConfidence.has(c.guven) ? c.guven : 'Düşük';
        return {
          ad: typeof c.ad === 'string' ? c.ad.trim() : 'Belirlenemeyen neden',
          tur,
          etmen_grubu: typeof c.etmen_grubu === 'string' ? c.etmen_grubu.trim() : '',
          etmen_bilimsel_ad: typeof c.etmen_bilimsel_ad === 'string' ? c.etmen_bilimsel_ad.trim() : '',
          konukcu_uyumu: typeof c.konukcu_uyumu === 'string' ? c.konukcu_uyumu.trim() : 'Belirtilmedi',
          mevsim_uyumu: typeof c.mevsim_uyumu === 'string' ? c.mevsim_uyumu.trim() : 'Bilgi yetersiz',
          kosul_uyumu: typeof c.kosul_uyumu === 'string' ? c.kosul_uyumu.trim() : 'Bilgi yetersiz',
          aciklama: typeof c.aciklama === 'string' ? c.aciklama.trim() : '',
          belirti_eslesmesi: sanitizeStringArray(c.belirti_eslesmesi),
          olasi_nedenler: sanitizeStringArray(c.olasi_nedenler),
          celiskili_bulgular: sanitizeStringArray(c.celiskili_bulgular),
          risk,
          guven,
          onleme: sanitizeStringArray(c.onleme),
          mudahale: sanitizeStringArray(c.mudahale),
        };
      })
      // Hastalık adlarını yalnızca seçilen bitki için eşleşen veri seti kayıtlarından kabul et.
      // Gemini'nin veri seti dışında bir hastalık adı üretmesi bu aşamada engellenir.
      .filter((candidate) => {
        if (candidate.tur !== 'Hastalık') return true;
        const candidateName = normalizeTurkish(candidate.ad);
        return matchedRecords.some(
          (record) => normalizeTurkish(record.hastalik) === candidateName
        );
      })
      .map((candidate) => {
        if (candidate.tur !== 'Hastalık') return candidate;
        const candidateName = normalizeTurkish(candidate.ad);
        const record = matchedRecords.find(
          (item) => normalizeTurkish(item.hastalik) === candidateName
        );
        if (!record) return candidate;
        return {
          ...candidate,
          ad: record.hastalik,
          etmen_grubu: record.etmen_grubu,
          etmen_bilimsel_ad: record.etmen_bilimsel_ad,
        };
      });

    const report = {
      gorsel_degerlendirme:
        typeof parsed.gorsel_degerlendirme === 'string'
          ? parsed.gorsel_degerlendirme.trim()
          : 'Görsel değerlendirme bilgisi döndürülemedi.',
      bitki_tespiti:
        typeof parsed.bitki_tespiti === 'string' ? parsed.bitki_tespiti.trim() : 'Belirlenemedi',
      genel_degerlendirme:
        typeof parsed.genel_degerlendirme === 'string'
          ? parsed.genel_degerlendirme.trim()
          : 'Kesin sonuç çıkarılamadı.',
      adaylar: safeCandidates,
      ek_bilgi_ihtiyaci: sanitizeStringArray(parsed.ek_bilgi_ihtiyaci),
      genel_uyari:
        typeof parsed.genel_uyari === 'string' && parsed.genel_uyari.trim().length > 0
          ? parsed.genel_uyari.trim()
          : 'Bu sonuç yapay zekâ destekli ön değerlendirmedir; kesin teşhis değildir.',
    };

    const parseFilterMs = performance.now() - parseStart;
    const totalMs = performance.now() - totalStart;
    const usage = response.usageMetadata;
    res.setHeader(
      'Server-Timing',
      `gemini;dur=${geminiMs.toFixed(1)}, parse_filter;dur=${parseFilterMs.toFixed(2)}, total;dur=${totalMs.toFixed(1)}`
    );
    console.info(
      `[AgroScan] /api/analyze model=${modelUsed} bitki=${bitkiTuru} foto=${cleanBase64 ? 'evet' : 'hayir'} deneme=${attempts} gemini=${(geminiMs / 1000).toFixed(2)}s parse_filter=${parseFilterMs.toFixed(2)}ms toplam=${(totalMs / 1000).toFixed(2)}s token=${usage?.promptTokenCount ?? '?'}/${usage?.thoughtsTokenCount ?? 0}/${usage?.candidatesTokenCount ?? '?'} aday=${safeCandidates.length}`
    );

    res.json({
      report,
      meta: {
        analiz_tarihi: new Date().toISOString(),
        secilen_bitki: bitkiTuru,
        eslesen_kayit_sayisi: matchedRecords.length,
        toplam_kayit_sayisi: diseases.length,
        fotograf_eklendi: Boolean(cleanBase64),
        eslesen_hastalik_adlari: matchedRecords.map((m) => m.hastalik),
      },
    });
  } catch (err) {
    console.error('Analiz hatası:', err);
    const formatted = formatErrorForClient(err);
    res.status(formatted.status).json({
      error: formatted.error,
      details: formatted.details,
      code: formatted.code,
    });
  }
});

async function startServer() {
  if (process.env.NODE_ENV === 'production') {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get(/^(?!\/api\/).*/, (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AgroScan AI sunucusu http://localhost:${PORT} adresinde çalışıyor (${diseases.length} hastalık kaydı yüklendi).`);
  });
}

startServer().catch((err) => {
  console.error('Sunucu başlatılamadı:', err);
  process.exit(1);
});
