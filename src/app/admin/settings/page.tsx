'use client';

import { Card, CardContent } from '@/components/ui/card';
import { Settings } from 'lucide-react';

export default function AdminSettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">Configurações</h1>
        <p className="text-gray-600 mt-1">Configurações gerais da plataforma</p>
      </div>

      <Card>
        <CardContent className="py-12 text-center">
          <Settings className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Em Desenvolvimento</h3>
          <p className="text-gray-600">
            Página de configurações será implementada em breve
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

