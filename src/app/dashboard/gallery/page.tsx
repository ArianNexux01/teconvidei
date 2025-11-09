'use client';

import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { galleryApi } from '@/lib/api-client';
import { useWedding } from '@/hooks/use-wedding';
import { Image, Upload, CheckCircle, XCircle, Clock } from 'lucide-react';

export default function GalleryPage() {
  const { data: wedding } = useWedding();

  const { data: photos = [] } = useQuery({
    queryKey: ['photos', wedding?.id],
    queryFn: async () => {
      if (!wedding?.id) return [];
      const { data } = await galleryApi.getAll(wedding.id);
      return data;
    },
    enabled: !!wedding?.id,
  });

  const stats = {
    total: photos.length,
    approved: photos.filter((p: any) => p.status === 'APPROVED').length,
    pending: photos.filter((p: any) => p.status === 'PENDING_APPROVAL').length,
    rejected: photos.filter((p: any) => p.status === 'REJECTED').length,
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold font-serif mb-2">Galeria de Fotos</h1>
        <p className="text-gray-600">Gerencie as fotos compartilhadas pelos convidados</p>
      </div>

      {/* Stats */}
      <div className="grid md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total</p>
                <p className="text-2xl font-bold">{stats.total}</p>
              </div>
              <Image className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Aprovadas</p>
                <p className="text-2xl font-bold">{stats.approved}</p>
              </div>
              <CheckCircle className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Pendentes</p>
                <p className="text-2xl font-bold">{stats.pending}</p>
              </div>
              <Clock className="h-8 w-8 text-yellow-600" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Rejeitadas</p>
                <p className="text-2xl font-bold">{stats.rejected}</p>
              </div>
              <XCircle className="h-8 w-8 text-red-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Gallery */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Fotos</CardTitle>
              <CardDescription>Aprove ou rejeite fotos enviadas pelos convidados</CardDescription>
            </div>
            <Button>
              <Upload className="h-4 w-4 mr-2" />
              Upload de Fotos
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {photos.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <Image className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p className="font-semibold mb-2">Nenhuma foto ainda</p>
              <p className="text-sm">As fotos enviadas pelos convidados aparecerão aqui</p>
            </div>
          ) : (
            <div className="grid md:grid-cols-4 gap-4">
              {photos.map((photo: any) => (
                <div key={photo.id} className="relative group">
                  <div className="aspect-square bg-gray-200 rounded-lg overflow-hidden">
                    <img
                      src={photo.url}
                      alt={photo.caption || 'Foto do casamento'}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center gap-2">
                    {photo.status === 'PENDING_APPROVAL' && (
                      <>
                        <Button size="sm" variant="secondary">
                          <CheckCircle className="h-4 w-4 mr-1" />
                          Aprovar
                        </Button>
                        <Button size="sm" variant="destructive">
                          <XCircle className="h-4 w-4 mr-1" />
                          Rejeitar
                        </Button>
                      </>
                    )}
                  </div>
                  <div className="absolute top-2 right-2">
                    <span
                      className={`px-2 py-1 rounded-full text-xs ${
                        photo.status === 'APPROVED'
                          ? 'bg-green-100 text-green-800'
                          : photo.status === 'REJECTED'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-yellow-100 text-yellow-800'
                      }`}
                    >
                      {photo.status === 'APPROVED'
                        ? 'Aprovada'
                        : photo.status === 'REJECTED'
                        ? 'Rejeitada'
                        : 'Pendente'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

