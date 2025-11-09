'use client';

import { Card, CardContent } from '@/components/ui/card';
import { Users } from 'lucide-react';

export default function AdminUsersPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Gerenciar Usuários</h1>
        <p className="text-gray-600 mt-1">Lista e administração de usuários</p>
      </div>

      <Card>
        <CardContent className="py-12 text-center">
          <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Em Desenvolvimento</h3>
          <p className="text-gray-600">
            Página de gerenciamento de usuários será implementada em breve
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

