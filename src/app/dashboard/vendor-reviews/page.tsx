'use client';

import { useQuery } from '@tanstack/react-query';
import { Star } from 'lucide-react';
import { api } from '@/lib/api';

interface Review {
  id: string;
  rating: number;
  comment: string | null;
  createdAt: string;
}

interface Profile {
  rating: number;
  reviewCount: number;
  reviews: Review[];
}

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString('pt-PT', { day: 'numeric', month: 'long', year: 'numeric' });

function Stars({ value }: { value: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" role="img" aria-label={`${value} em 5 estrelas`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} className={`h-4 w-4 ${n <= value ? 'fill-yellow-400 text-yellow-400' : 'text-ink-soft/60'}`} aria-hidden />
      ))}
    </span>
  );
}

export default function VendorReviewsPage() {
  const { data: profile, isLoading } = useQuery<Profile | null>({
    queryKey: ['my-vendor-profile'],
    queryFn: async () => (await api.get('/vendor-profiles/my-profile')).data,
    retry: false,
  });

  if (isLoading) {
    return <p className="text-sm text-ink-soft/80">A carregar...</p>;
  }

  if (!profile) {
    return (
      <div className="space-y-2">
        <h1 className="font-display text-2xl leading-tight text-ink sm:text-4xl">Avaliações</h1>
        <p className="text-ink-soft">Crie primeiro o perfil da sua empresa para receber avaliações.</p>
      </div>
    );
  }

  const reviews = profile.reviews ?? [];
  const distribution = [5, 4, 3, 2, 1].map((stars) => ({
    stars,
    count: reviews.filter((r) => r.rating === stars).length,
  }));
  const partial = profile.reviewCount > reviews.length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl leading-tight text-ink sm:text-4xl">Avaliações</h1>
        <p className="mt-1 text-ink-soft">O que os clientes dizem sobre o seu trabalho</p>
      </div>

      <section className="grid gap-4 rounded-[1.5rem] border border-hairline/70 bg-white p-4 sm:p-5 sm:grid-cols-2 shadow-[0_12px_40px_-30px_rgba(34,28,26,0.35)]">
        <div>
          <p className="text-sm text-ink-soft">Avaliação média</p>
          <p className="mt-1 flex items-center gap-2 text-3xl font-semibold text-ink sm:text-4xl">
            <Star className="h-8 w-8 fill-yellow-400 text-yellow-400" aria-hidden />
            {profile.reviewCount > 0 ? profile.rating.toFixed(1) : '-'}
          </p>
          <p className="mt-1 text-sm text-ink-soft/80">{profile.reviewCount} avaliações</p>
        </div>

        {reviews.length > 0 && (
          <div>
            <p className="mb-2 text-sm text-ink-soft">
              {partial ? `Distribuição das últimas ${reviews.length} avaliações` : 'Distribuição'}
            </p>
            <ul className="space-y-1.5">
              {distribution.map(({ stars, count }) => (
                <li key={stars} className="flex items-center gap-3 text-sm">
                  <span className="w-8 shrink-0 whitespace-nowrap text-ink-soft">{stars} ★</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-sand/60" aria-hidden>
                    <div className="h-full bg-yellow-400" style={{ width: `${(count / reviews.length) * 100}%` }} />
                  </div>
                  <span className="w-6 shrink-0 text-right tabular-nums text-ink-soft">{count}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {reviews.length === 0 ? (
        <div className="rounded-[1.5rem] border border-hairline/70 bg-white p-6 sm:p-8 text-center shadow-[0_12px_40px_-30px_rgba(34,28,26,0.35)]">
          <p className="font-medium text-ink">Ainda não tem avaliações</p>
          <p className="mt-1 text-sm text-ink-soft">Depois de prestar os seus serviços, os clientes poderão avaliar o seu trabalho.</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {reviews.map((review) => (
            <li key={review.id} className="rounded-[1.5rem] border border-hairline/70 bg-white p-4 sm:p-5 shadow-[0_12px_40px_-30px_rgba(34,28,26,0.35)]">
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                <Stars value={review.rating} />
                <time className="text-sm text-ink-soft/80" dateTime={review.createdAt}>
                  {formatDate(review.createdAt)}
                </time>
              </div>
              {review.comment && <p className="mt-3 whitespace-pre-line break-words text-ink-soft">{review.comment}</p>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
