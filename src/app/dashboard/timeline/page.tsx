'use client';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Calendar, CheckCircle, Clock, AlertCircle } from 'lucide-react';

// Mock data - será conectado ao backend depois
const mockTasks = [
  {
    id: '1',
    title: 'Enviar convites',
    description: 'Finalizar e enviar todos os convites digitais',
    status: 'TODO',
    priority: 'HIGH',
    dueDate: '2025-04-15',
    category: '2 meses antes',
  },
  {
    id: '2',
    title: 'Confirmar cardápio com buffet',
    description: 'Definir menu final com o fornecedor',
    status: 'IN_PROGRESS',
    priority: 'MEDIUM',
    dueDate: '2025-05-01',
    category: '1 mês antes',
  },
  {
    id: '3',
    title: 'Contratar fotógrafo',
    description: 'Fechar contrato com fotógrafo',
    status: 'COMPLETED',
    priority: 'HIGH',
    dueDate: '2025-03-01',
    category: '3 meses antes',
  },
];

export default function TimelinePage() {
  const stats = {
    total: mockTasks.length,
    completed: mockTasks.filter((t) => t.status === 'COMPLETED').length,
    inProgress: mockTasks.filter((t) => t.status === 'IN_PROGRESS').length,
    todo: mockTasks.filter((t) => t.status === 'TODO').length,
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold font-serif mb-2">Cronograma</h1>
        <p className="text-gray-600">Gerencie suas tarefas e prazos</p>
      </div>

      {/* Stats */}
      <div className="grid md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total de Tarefas</p>
                <p className="text-2xl font-bold">{stats.total}</p>
              </div>
              <Calendar className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Concluídas</p>
                <p className="text-2xl font-bold">{stats.completed}</p>
              </div>
              <CheckCircle className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Em Andamento</p>
                <p className="text-2xl font-bold">{stats.inProgress}</p>
              </div>
              <Clock className="h-8 w-8 text-orange-600" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Pendentes</p>
                <p className="text-2xl font-bold">{stats.todo}</p>
              </div>
              <AlertCircle className="h-8 w-8 text-yellow-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tasks by Category */}
      <Card>
        <CardHeader>
          <CardTitle>Tarefas por Período</CardTitle>
          <CardDescription>Organize suas tarefas por prazos</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            {['3 meses antes', '2 meses antes', '1 mês antes'].map((category) => {
              const categoryTasks = mockTasks.filter((t) => t.category === category);
              if (categoryTasks.length === 0) return null;

              return (
                <div key={category}>
                  <h3 className="font-semibold mb-3 text-gray-700">{category}</h3>
                  <div className="space-y-3">
                    {categoryTasks.map((task) => (
                      <div
                        key={task.id}
                        className="flex items-center justify-between p-4 border rounded-lg"
                      >
                        <div className="flex items-start gap-3 flex-1">
                          <div
                            className={`mt-1 h-5 w-5 rounded-full flex items-center justify-center ${
                              task.status === 'COMPLETED'
                                ? 'bg-green-100'
                                : task.status === 'IN_PROGRESS'
                                ? 'bg-orange-100'
                                : 'bg-gray-100'
                            }`}
                          >
                            {task.status === 'COMPLETED' && (
                              <CheckCircle className="h-4 w-4 text-green-600" />
                            )}
                          </div>
                          <div className="flex-1">
                            <h4 className="font-semibold mb-1">{task.title}</h4>
                            <p className="text-sm text-gray-600 mb-2">{task.description}</p>
                            <div className="flex items-center gap-3 text-xs text-gray-500">
                              <span>Prazo: {new Date(task.dueDate).toLocaleDateString('pt-BR')}</span>
                              <span
                                className={`px-2 py-1 rounded-full ${
                                  task.priority === 'HIGH'
                                    ? 'bg-red-100 text-red-800'
                                    : 'bg-blue-100 text-blue-800'
                                }`}
                              >
                                {task.priority === 'HIGH' ? 'Alta' : 'Média'}
                              </span>
                            </div>
                          </div>
                        </div>
                        {task.status !== 'COMPLETED' && (
                          <Button size="sm" variant="outline">
                            Marcar como concluída
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

