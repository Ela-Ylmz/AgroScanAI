export type PlantType = 'domates' | 'salatalık' | 'biber' | 'patates' | 'havuç';

export type AffectedRegion = 'yaprak' | 'gövde' | 'kök' | 'meyve';

export type SymptomOption =
  | 'sararma'
  | 'kahverengi lekeler'
  | 'beyaz tabaka'
  | 'solma'
  | 'çürüme'
  | 'delikler'
  | 'yaprak kıvrılması';

export type SeasonOption = 'İlkbahar' | 'Yaz' | 'Sonbahar' | 'Kış';

export type WateringOption =
  | 'Her gün'
  | '2-3 günde bir'
  | 'Haftada bir'
  | 'Düzensiz / Toprak kurudukça'
  | 'Çok sık / Toprak sürekli nemli';

export type EnvironmentOption = 'sera' | 'açık tarla' | 'saksı';

export type RiskLevel = 'Düşük' | 'Orta' | 'Yüksek' | 'Belirsiz';
export type ConfidenceLevel = 'Düşük' | 'Orta' | 'Yüksek';

export interface DiseaseRecord {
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

export interface AnalysisCandidate {
  ad: string;
  tur:
    | 'Hastalık'
    | 'Sulama sorunu'
    | 'Besin sorunu'
    | 'Çevresel stres'
    | 'Fiziksel zarar'
    | 'Diğer';
  etmen_grubu: string;
  etmen_bilimsel_ad: string;
  konukcu_uyumu: string;
  mevsim_uyumu: string;
  kosul_uyumu: string;
  aciklama: string;
  belirti_eslesmesi: string[];
  olasi_nedenler: string[];
  celiskili_bulgular: string[];
  risk: RiskLevel;
  guven: ConfidenceLevel;
  onleme: string[];
  mudahale: string[];
}

export interface AnalysisReport {
  gorsel_degerlendirme: string;
  bitki_tespiti: string;
  genel_degerlendirme: string;
  adaylar: AnalysisCandidate[];
  ek_bilgi_ihtiyaci: string[];
  genel_uyari: string;
}

export interface AnalysisMeta {
  analiz_tarihi: string;
  secilen_bitki: PlantType;
  eslesen_kayit_sayisi: number;
  toplam_kayit_sayisi: number;
  fotograf_eklendi: boolean;
  eslesen_hastalik_adlari: string[];
}

export interface AnalysisApiResponse {
  report: AnalysisReport;
  meta: AnalysisMeta;
}

export interface AnalysisFormPayload {
  bitkiTuru: PlantType;
  bolgeler: AffectedRegion[];
  belirtiler: SymptomOption[];
  mevsim: SeasonOption;
  sulama: WateringOption;
  ortam: EnvironmentOption;
  sicaklik?: string;
  nem?: string;
  yagis?: string;
  ekNot?: string;
  imageBase64?: string | null;
  imageMimeType?: string | null;
  imageFileName?: string | null;
}

export interface ApiErrorResponse {
  error: string;
  details?: string;
  code?: string;
}

export interface SavedAnalysis {
  id: string;
  createdAt: string;
  report: AnalysisReport;
  meta: AnalysisMeta;
}
