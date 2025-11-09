'use client';

import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { FileText, Users, Heart, TrendingUp, Calendar, MessageSquare } from 'lucide-react';
import { apiClient } from '@/lib/api-client';

export default function AdminDashboard() {
  // Buscar estatísticas de templates
  const { data: templateStats } = useQuery({
    queryKey: ['template-stats'],
    queryFn: async () => {
      const response = await apiClient.api.get('/admin/templates/stats');
      return response.data;
    },
  });

  const stats = [
    {
      title: 'Templates Ativos',
      value: templateStats?.active || 0,
      icon: FileText,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
    },
    {
      title: 'Total de Templates',
      value: templateStats?.total || 0,
      icon: TrendingUp,
      color: 'text-green-600',
      bgColor: 'bg-green-50',
    },
    {
      title: 'Casamentos',
      value: '-',
      icon: Heart,
      color: 'text-pink-600',
      bgColor: 'bg-pink-50',
    },
    {
      title: 'Usuários',
      value: '-',
      icon: Users,
      color: 'text-purple-600',
      bgColor: 'bg-purple-50',
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Dashboard Admin</h1>
        <p className="text-gray-600 mt-1">Visão geral da plataforma Te Convidei</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.title}>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">{stat.title}</p>
                    <p className="text-3xl font-bold text-gray-900 mt-2">{stat.value}</p>
                  </div>
                  <div className={`${stat.bgColor} p-3 rounded-lg`}>
                    <Icon className={`h-6 w-6 ${stat.color}`} />
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Templates por Categoria */}
      {templateStats?.byCategory && (
        <Card>
          <CardHeader>
            <CardTitle>Templates por Categoria</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {templateStats.byCategory.map((cat: any) => (
                <div key={cat.category} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-pink-500 rounded-full"></div>
                    <span className="text-sm text-gray-700 capitalize">{cat.category || 'Sem categoria'}</span>
                  </div>
                  <span className="text-sm font-medium text-gray-900">{cat._count} templates</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Atividades Recentes */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Atividades Recentes
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-sm text-gray-500 text-center py-8">
            Nenhuma atividade recente
          </div>
        </CardContent>
      </Card>

      {/* Links Rápidos */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="hover:shadow-lg transition-shadow cursor-pointer">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="bg-pink-50 p-3 rounded-lg">
                <FileText className="h-6 w-6 text-pink-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">Gerenciar Templates</h3>
                <p className="text-sm text-gray-600">Criar e editar templates de convites</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg transition-shadow cursor-pointer">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="bg-purple-50 p-3 rounded-lg">
                <Users className="h-6 w-6 text-purple-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">Gerenciar Usuários</h3>
                <p className="text-sm text-gray-600">Ver e administrar usuários da plataforma</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

