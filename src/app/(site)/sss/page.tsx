// src/app/(site)/sss/page.tsx
import type { Metadata } from 'next';
import { ContentPage } from '@/components/content-page';
import { FAQ } from '@/lib/faq';

export const metadata: Metadata = {
  title: 'Sık sorulan sorular',
  description: 'Topluluk Kur hakkında sık sorulan sorular: ücretler, link onayı, QR, harita, KVKK.',
};



export default function FaqPage() {
  return (
    <ContentPage title="Sık sorulan sorular" lead="Aradığını bulamazsan İletişim sayfasından bize yaz.">
      <div className="space-y-3">
        {FAQ.map((item) => (
          <details key={item.id} id={item.id} className="group scroll-mt-24 rounded-2xl border border-line bg-white p-5">
            <summary className="cursor-pointer list-none font-semibold">
              <span className="flex items-center justify-between gap-4">
                {item.q}
                <span aria-hidden="true" className="text-brand-700 transition group-open:rotate-45">
                  +
                </span>
              </span>
            </summary>
            <p className="mt-3 text-muted">{item.a}</p>
          </details>
        ))}
      </div>
    </ContentPage>
  );
}
