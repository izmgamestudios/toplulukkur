// src/app/panel/[slug]/paylas/page.tsx
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { CopyButton } from '@/components/copy-button';
import { joinUrl, qrSvg } from '@/lib/qr';
import { getCommunityContext } from '../community-context';
import { CommunityHeader } from '../community-header';

export const metadata: Metadata = { title: 'Paylaş ve QR' };

export default function SharePage({ params }: PageProps<'/panel/[slug]/paylas'>) {
  return (
    <main className="mx-auto max-w-[1400px] px-4 py-10">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-white" aria-busy="true" />}>
        <ShareTab params={params} />
      </Suspense>
    </main>
  );
}

async function ShareTab({ params }: { params: PageProps<'/panel/[slug]/paylas'>['params'] }) {
  const { slug } = await params;
  const ctx = await getCommunityContext(slug, '/paylas');
  const { community } = ctx;

  const plainUrl = joinUrl(community.slug);
  const qrUrl = joinUrl(community.slug, 'qr');
  // Generated locally from our own URL: safe to inline.
  const svg = await qrSvg(qrUrl);
  const shareText = `${community.name} topluluğuna katıl: ${plainUrl}`;
  const qrBase = `/c/${community.slug}/qr`;

  return (
    <>
      <CommunityHeader ctx={ctx} active="paylas" />

      {!community.is_public ? (
        <p className="mt-6 rounded-2xl bg-amber-50 p-5 text-amber-800">
          Topluluğun gizli. Katılım sayfası ve QR kodu yalnızca herkese açık topluluklarda çalışır.
        </p>
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_380px]">
          <section className="space-y-6">
            <div className="rounded-2xl border border-line bg-white p-5">
              <h2 className="font-semibold">Katılım linki</h2>
              <p className="mt-1 text-sm text-muted">
                Bu linkten gelen başvurular Kişiler panosunda “Hedef kitle” sütununa KVKK onayıyla düşer.
              </p>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <input
                  readOnly
                  value={plainUrl}
                  aria-label="Katılım linki"
                  className="w-full rounded-xl border border-line bg-canvas px-3 py-2.5 font-mono text-sm"
                />
                <CopyButton value={plainUrl} />
              </div>
              <div className="mt-3 flex flex-wrap gap-2 text-sm">
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-xl border border-line px-3 py-2 hover:bg-canvas"
                >
                  WhatsApp’ta paylaş
                </a>
                <a
                  href={`https://t.me/share/url?url=${encodeURIComponent(plainUrl)}&text=${encodeURIComponent(community.name)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-xl border border-line px-3 py-2 hover:bg-canvas"
                >
                  Telegram’da paylaş
                </a>
                <a
                  href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(plainUrl)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-xl border border-line px-3 py-2 hover:bg-canvas"
                >
                  LinkedIn’de paylaş
                </a>
              </div>
            </div>

            <div className="rounded-2xl border border-line bg-white p-5">
              <h2 className="font-semibold">QR nerede işe yarar?</h2>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted">
                <li>Etkinlik afişleri, roll-up ve masa kartları</li>
                <li>Sunumun son slaytı ve kartvizit arkası</li>
                <li>Kafe, kütüphane ve kampüs panoları (yerel topluluklar için)</li>
              </ul>
              <p className="mt-3 text-sm text-muted">
                QR ile gelen kişiler <span className="rounded bg-brand-50 px-1.5 py-0.5 text-brand-700">qr</span>{' '}
                etiketiyle kaydedilir; hangi kanalın işe yaradığını görürsün.
              </p>
            </div>
          </section>

          <aside className="h-fit rounded-2xl border border-line bg-white p-5 text-center">
            <h2 className="font-semibold">QR katılım kodu</h2>
            <div
              className="mx-auto mt-4 w-64 [&_svg]:h-auto [&_svg]:w-full"
              role="img"
              aria-label={`${community.name} katılım sayfası QR kodu`}
              dangerouslySetInnerHTML={{ __html: svg }}
            />
            <p className="mt-2 break-all font-mono text-xs text-muted">{qrUrl}</p>
            <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
              <a href={`${qrBase}?format=png&size=1024&indir=1`} className="rounded-xl bg-brand-600 px-3 py-2.5 font-semibold text-white hover:bg-brand-700">
                PNG indir
              </a>
              <a href={`${qrBase}?format=svg&indir=1`} className="rounded-xl border border-line px-3 py-2.5 font-semibold hover:bg-canvas">
                SVG indir (baskı)
              </a>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
