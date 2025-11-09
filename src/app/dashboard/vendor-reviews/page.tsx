'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Star, Heart } from 'lucide-react';

export default function VendorReviewsPage() {
  // TODO: Fetch vendor reviews from API
  const reviews = []; // Placeholder
  const stats = {
    averageRating: 0,
    totalReviews: 0,
    distribution: {
      5: 0,
      4: 0,
      3: 0,
      2: 0,
      1: 0,
    },
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold font-serif mb-2">Avaliações</h1>
        <p className="text-gray-600">Veja o que os casais estão dizendo sobre você</p>
      </div>

      {/* Stats */}
      <Card>
        <CardHeader>
          <CardTitle>Estatísticas</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="text-center p-6 bg-gradient-to-br from-yellow-50 to-yellow-100 rounded-lg">
              <div className="flex items-center justify-center gap-2 text-4xl font-bold text-yellow-600 mb-2">
                <Star className="h-10 w-10 fill-current" />
                {stats.averageRating > 0 ? stats.averageRating.toFixed(1) : '—'}
              </div>
              <p className="text-sm text-gray-600">Avaliação Média</p>
            </div>
            <div className="text-center p-6 bg-gradient-to-br from-pink-50 to-pink-100 rounded-lg">
              <div className="text-4xl font-bold text-pink-600 mb-2">
                {stats.totalReviews}
              </div>
              <p className="text-sm text-gray-600">Total de Avaliações</p>
            </div>
          </div>

          {stats.totalReviews > 0 && (
            <div className="mt-6 space-y-2">
              {[5, 4, 3, 2, 1].map((stars) => (
                <div key={stars} className="flex items-center gap-3">
                  <span className="text-sm font-medium w-12">{stars} ★</span>
                  <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-yellow-400"
                      style={{
                        width: `${stats.totalReviews > 0 ? (stats.distribution[stars as keyof typeof stats.distribution] / stats.totalReviews) * 100 : 0}%`,
                      }}
                    />
                  </div>
                  <span className="text-sm text-gray-600 w-12">
                    {stats.distribution[stars as keyof typeof stats.distribution]}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Reviews List */}
      {reviews.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-gray-500">
            <Heart className="h-12 w-12 mx-auto mb-4 text-gray-400" />
            <p className="font-semibold mb-2">Nenhuma avaliação ainda</p>
            <p className="text-sm">
              Depois de prestar seus serviços, os casais poderão avaliar seu trabalho
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {reviews.map((review: any) => (
            <Card key={review.id}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-lg">{review.weddingName}</CardTitle>
                    <CardDescription>{review.coupleName}</CardDescription>
                  </div>
                  <div className="flex items-center gap-1">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`h-4 w-4 ${
                          i < review.rating
                            ? 'fill-yellow-400 text-yellow-400'
                            : 'text-gray-300'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </CardHeader>
              {review.comment && (
                <CardContent>
                  <p className="text-gray-600">{review.comment}</p>
                  <p className="text-xs text-gray-400 mt-2">{review.createdAt}</p>
                </CardContent>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

