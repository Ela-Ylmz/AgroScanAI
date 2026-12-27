import { ArrowRight, Leaf, ShieldCheck, Sprout } from 'lucide-react';

interface HowItWorksProps {
  onGoToDiagnosis: () => void;
}

export function HowItWorks({ onGoToDiagnosis }: HowItWorksProps) {
  const steps = [
    {
      num: '01.',
      title: 'Fotoğraf ve gözlem bilgilerini girin',
      body: 'Bitki türünü, sorunlu bölgeyi, gördüğünüz belirtileri, mevsimi, sulama sıklığını ve yetiştirme ortamını seçin. İsterseniz net bir JPG veya PNG fotoğraf ekleyin.',
    },
    {
      num: '02.',
      title: 'Konukçu uyumlu veri seti filtrelenir',
      body: 'Sunucu, 50 hastalık kaydını içeren referans veri setinden yalnızca seçtiğiniz bitkiyle uyumlu kayıtları ayırır ve güvenli biçimde analiz istemine ekler.',
    },
    {
      num: '03.',
      title: 'Yapay zekâ destekli ön değerlendirme',
      body: 'Gemini görsel ve metinsel verileri birlikte inceler; en fazla üç olası hastalık veya hastalık dışı nedeni (sulama, besin, stres) nitel güven düzeyi ve güvenli bakım önerileriyle raporlar.',
    },
  ];

  const principles = [
    {
      Icon: ShieldCheck,
      title: 'Kesin teşhis iddiası yok',
      body: 'Model tahminleri laboratuvar sonucu olarak sunulmaz. Yetersiz görüntüde veya belirsiz belirtilerde dürüstçe ek bilgi istenir.',
    },
    {
      Icon: Leaf,
      title: 'Rastgele ilaç önerisi yok',
      body: 'Kimyasal ilaç adı, etken madde veya doz verilmez. Kimyasal mücadele gereken durumlarda ruhsatlı ürün etiketi ve ziraat mühendisine yönlendirilir.',
    },
    {
      Icon: Sprout,
      title: 'Gizli ve hafif mimari',
      body: 'Üyelik, veritabanı veya kullanıcı takibi yoktur. Fotoğraflarınız kalıcı olarak saklanmaz; yalnızca anlık ön değerlendirme için işlenir.',
    },
  ];

  return (
    <section className="space-y-8" aria-label="AgroScan AI nasıl çalışır">
      <div className="bg-white border border-sage-border rounded-2xl p-6 sm:p-10">
        <div className="max-w-2xl mb-8">
          <h2 className="text-2xl sm:text-3xl font-bold text-forest">
            AgroScan AI nasıl çalışır?
          </h2>
          <p className="text-sm sm:text-base text-ink-muted mt-2 leading-relaxed">
            Ücretsiz ve hafif bir erken uyarı prototipi olarak fotoğraf gözlemini, yetiştirme koşullarını ve 50 hastalık kaydını tek bir akışta birleştirir.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {steps.map((step) => (
            <div
              key={step.num}
              className="pt-5 border-t border-sage-border flex flex-col"
            >
              <span className="font-mono text-sm font-medium text-forest-mid tabular-nums mb-2">
                {step.num}
              </span>
              <h3 className="text-lg font-semibold text-forest mb-2">
                {step.title}
              </h3>
              <p className="text-sm text-ink-muted leading-relaxed">
                {step.body}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-forest text-white rounded-2xl p-6 sm:p-10">
        <h3 className="text-xl sm:text-2xl font-semibold mb-6">
          Güvenlik ve sorumluluk ilkelerimiz
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {principles.map(({ Icon, title, body }) => (
            <div key={title} className="space-y-2.5">
              <div className="w-9 h-9 rounded-lg bg-forest-mid flex items-center justify-center text-sage-tint">
                <Icon className="w-5 h-5" />
              </div>
              <h4 className="text-base font-semibold">{title}</h4>
              <p className="text-sm text-sage-tint/85 leading-relaxed">{body}</p>
            </div>
          ))}
        </div>

        <div className="mt-8 pt-6 border-t border-white/15 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <p className="text-xs text-sage-tint/80 max-w-xl">
            Gerçek API hatalarında sahte veya tahmini sonuç üretilmez; sorun şeffaf biçimde kullanıcıya bildirilir.
          </p>
          <button
            type="button"
            onClick={onGoToDiagnosis}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-white text-forest hover:bg-sage-tint text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Ön Değerlendirmeye Geç
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </section>
  );
}
