const PILLARS = [
  {
    index: '01',
    title: 'قهوة مختارة وتحميص متوازن',
    description:
      'نختار حبوباً عالية الجودة ونحضر كل كوب من الإسبريسو حتى الآيس لاتيه والأناناس لاتيه بدقة تبرز الطعم الغني.',
  },
  {
    index: '02',
    title: 'حلويات تُحضّر فور الطلب',
    description:
      'من الكريب الفرنسي والفوتشيني كريب إلى الوافل وبان كيك Stay الخاص، نقدمها دافئة بلمسات شوكولا ولوتس وبستاشيو طازجة.',
  },
  {
    index: '03',
    title: 'مساحة هادئة للبقاء',
    description:
      'صُمم Stay ليكون مكانك المفضل للعمل الهادئ، اللقاءات الدافئة، أو استراحة سريعة تستعيد فيها مزاجك.',
  },
];

export function AboutSection() {
  return (
    <section
      id="about"
      className="bg-[#E9DFCE] border-y border-[#3B2318]/10 py-16 sm:py-20"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          <div className="lg:col-span-4 space-y-3">
            <p className="text-sm font-semibold text-[#9C6F3E]">عن كافيه Stay</p>
            <h2
              className="font-display font-bold text-[#2E1B12] text-2xl sm:text-3xl leading-snug"
              style={{ textWrap: 'balance' }}
            >
              تفاصيل دافئة صُنعت لتجعلك تبقى أطول
            </h2>
            <p className="text-sm sm:text-base text-[#3B2318]/80 leading-relaxed">
              اسمنا دعوة بسيطة للاستمتاع باللحظة دون استعجال؛ كوب قهوة متقن، طبق
              حلو طازج، ومكان يشعرك بالراحة منذ الخطوة الأولى.
            </p>
          </div>

          <div className="lg:col-span-8 divide-y divide-[#3B2318]/12 border-t lg:border-t-0 lg:border-r border-[#3B2318]/12 lg:pr-10">
            {PILLARS.map((pillar) => (
              <div
                key={pillar.index}
                className="py-6 first:pt-6 lg:first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-baseline gap-3 sm:gap-6"
              >
                <span className="font-display text-lg font-bold text-[#9C6F3E] tabular-nums shrink-0">
                  {pillar.index}.
                </span>
                <div className="space-y-1.5">
                  <h3 className="font-display text-lg font-bold text-[#2E1B12]">
                    {pillar.title}
                  </h3>
                  <p className="text-sm sm:text-base text-[#3B2318]/80 leading-relaxed max-w-2xl">
                    {pillar.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
