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
        <Star key={n} className={`h-4 w-4 ${n <= value ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}`} aria-hidden />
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
    return <p className="text-sm text-gray-500">A carregar...</p>;
  }

  if (!profile) {
    return (
      <div className="space-y-2">
        <h1 className="text-3xl font-bold text-gray-900">Avaliações</h1>
        <p className="text-gray-600">Crie primeiro o perfil da sua empresa para receber avaliações.</p>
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
        <h1 className="text-3xl font-bold text-gray-900">Avaliações</h1>
        <p className="mt-1 text-gray-600">O que os clientes dizem sobre o seu trabalho</p>
      </div>

      <section className="grid gap-4 rounded-lg border border-gray-200 bg-white p-5 sm:grid-cols-2">
        <div>
          <p className="text-sm text-gray-600">Avaliação média</p>
          <p className="mt-1 flex items-center gap-2 text-4xl font-semibold text-gray-900">
            <Star className="h-8 w-8 fill-yellow-400 text-yellow-400" aria-hidden />
            {profile.reviewCount > 0 ? profile.rating.toFixed(1) : '-'}
          </p>
          <p className="mt-1 text-sm text-gray-500">{profile.reviewCount} avaliações</p>
        </div>

        {reviews.length > 0 && (
          <div>
            <p className="mb-2 text-sm text-gray-600">
              {partial ? `Distribuição das últimas ${reviews.length} avaliações` : 'Distribuição'}
            </p>
            <ul className="space-y-1.5">
              {distribution.map(({ stars, count }) => (
                <li key={stars} className="flex items-center gap-3 text-sm">
                  <span className="w-8 text-gray-700">{stars} ★</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-gray-100" aria-hidden>
                    <div className="h-full bg-yellow-400" style={{ width: `${(count / reviews.length) * 100}%` }} />
                  </div>
                  <span className="w-6 text-right tabular-nums text-gray-600">{count}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {reviews.length === 0 ? (
        <div className="rounded-lg border border-gray-200 bg-white p-8 text-center">
          <p className="font-medium text-gray-900">Ainda não tem avaliações</p>
          <p className="mt-1 text-sm text-gray-600">Depois de prestar os seus serviços, os clientes poderão avaliar o seu trabalho.</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {reviews.map((review) => (
            <li key={review.id} className="rounded-lg border border-gray-200 bg-white p-5">
              <div className="flex items-center justify-between gap-4">
                <Stars value={review.rating} />
                <time className="text-sm text-gray-500" dateTime={review.createdAt}>
                  {formatDate(review.createdAt)}
                </time>
              </div>
              {review.comment && <p className="mt-3 text-gray-700">{review.comment}</p>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
