'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { 
  Plus, 
  Edit2, 
  Trash2, 
  Eye, 
  EyeOff, 
  Star,
  Code,
  X,
  Check,
  FileText
} from 'lucide-react';
import { apiClient } from '@/lib/api-client';
import { toast } from 'sonner';
import { TemplatePreviewDialog, TemplateThumb } from '@/components/template-preview';

export default function AdminTemplatesPage() {
  const queryClient = useQueryClient();
  const [showEditor, setShowEditor] = useState(false);
  const [previewing, setPreviewing] = useState<{ title: string; name?: string; html?: string } | null>(null);
  const [editingTemplate, setEditingTemplate] = useState<any>(null);
  const [formData, setFormData] = useState({
    name: '',
    displayName: '',
    description: '',
    category: '',
    htmlContent: '',
    preview: '📄',
    colors: ['#ffffff', '#000000'],
    tags: [] as string[],
  });

  // Buscar templates
  const { data: templates, isLoading } = useQuery({
    queryKey: ['admin-templates'],
    queryFn: async () => {
      const response = await apiClient.api.get('/admin/templates?includeInactive=true');
      return response.data;
    },
  });

  // Criar template
  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      return apiClient.api.post('/admin/templates', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-templates'] });
      toast.success('Template criado com sucesso!');
      resetForm();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Erro ao criar template');
    },
  });

  // Atualizar template
  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      return apiClient.api.put(`/admin/templates/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-templates'] });
      toast.success('Template atualizado com sucesso!');
      resetForm();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Erro ao atualizar template');
    },
  });

  // Deletar template
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiClient.api.delete(`/admin/templates/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-templates'] });
      toast.success('Template deletado com sucesso!');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Erro ao deletar template');
    },
  });

  // Toggle ativo/inativo
  const toggleActiveMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiClient.api.put(`/admin/templates/${id}/toggle-active`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-templates'] });
      toast.success('Status alterado com sucesso!');
    },
  });

  // Definir como padrão
  const setDefaultMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiClient.api.put(`/admin/templates/${id}/set-default`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-templates'] });
      toast.success('Template definido como padrão!');
    },
  });

  const resetForm = () => {
    setFormData({
      name: '',
      displayName: '',
      description: '',
      category: '',
      htmlContent: '',
      preview: '📄',
      colors: ['#ffffff', '#000000'],
      tags: [],
    });
    setEditingTemplate(null);
    setShowEditor(false);
  };

  const handleEdit = (template: any) => {
    setEditingTemplate(template);
    setFormData({
      name: template.name,
      displayName: template.displayName,
      description: template.description || '',
      category: template.category || '',
      htmlContent: template.htmlContent,
      preview: template.preview || '📄',
      colors: template.colors || [],
      tags: template.tags || [],
    });
    setShowEditor(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (editingTemplate) {
      updateMutation.mutate({
        id: editingTemplate.id,
        data: formData,
      });
    } else {
      createMutation.mutate(formData);
    }
  };

  const handleDelete = (id: string, name: string) => {
    if (confirm(`Tem certeza que deseja deletar o template "${name}"?`)) {
      deleteMutation.mutate(id);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-pink-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">Gerenciar Templates</h1>
          <p className="text-gray-600 mt-1">Crie e edite templates de convites</p>
        </div>
        <Button onClick={() => setShowEditor(true)} className="w-full gap-2 whitespace-nowrap sm:w-auto">
          <Plus className="h-4 w-4" />
          Novo Template
        </Button>
      </div>

      {/* Editor Modal */}
      {showEditor && (
        <Card className="border-2 border-pink-500">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="min-w-0">
                {editingTemplate ? 'Editar Template' : 'Novo Template'}
              </CardTitle>
              <Button variant="ghost" size="icon" onClick={resetForm} className="shrink-0" aria-label="Fechar">
                <X className="h-5 w-5" />
              </Button>
            </div>
            <CardDescription>
              Preencha os campos abaixo para criar/editar um template
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <Label>Nome (slug)</Label>
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="floral-elegante"
                    required
                    disabled={!!editingTemplate}
                  />
                  <p className="text-xs text-gray-500 mt-1">Identificador único (não pode ser alterado)</p>
                </div>

                <div>
                  <Label>Nome de Exibição</Label>
                  <Input
                    value={formData.displayName}
                    onChange={(e) => setFormData({ ...formData, displayName: e.target.value })}
                    placeholder="Floral Elegante"
                    required
                  />
                </div>
              </div>

              <div>
                <Label>Descrição</Label>
                <Textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Design sofisticado com flores..."
                  rows={2}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <Label>Categoria</Label>
                  <Input
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    placeholder="romantic"
                  />
                </div>

                <div>
                  <Label>Pré-visualização</Label>
                  <Button
                    type="button"
                    variant="outline"
                    className="mt-1 h-auto min-h-10 w-full whitespace-normal"
                    disabled={!formData.htmlContent.trim()}
                    onClick={() =>
                      setPreviewing({ title: formData.displayName || 'Novo modelo', html: formData.htmlContent })
                    }
                  >
                    Ver o convite com o HTML atual
                  </Button>
                </div>
              </div>

              <div>
                <Label className="flex items-center gap-2">
                  <Code className="h-4 w-4" />
                  HTML do Template
                </Label>
                <Textarea
                  value={formData.htmlContent}
                  onChange={(e) => setFormData({ ...formData, htmlContent: e.target.value })}
                  placeholder="<!DOCTYPE html>..."
                  rows={12}
                  className="font-mono text-xs sm:text-sm"
                  required
                />
                <p className="text-xs text-gray-500 mt-1 break-words">
                  Use variáveis como {`{{coupleName1}}`}, {`{{ceremonyVenue}}`}, {`{{ceremonyGoogleMapsLink}}`}, etc.
                </p>
              </div>

              <div className="flex flex-col gap-3 pt-4 sm:flex-row">
                <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending}>
                  {editingTemplate ? 'Atualizar' : 'Criar'} Template
                </Button>
                <Button type="button" variant="outline" onClick={resetForm}>
                  Cancelar
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Lista de Templates */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {templates?.map((template: any) => (
          <Card key={template.id} className={!template.isActive ? 'opacity-60' : ''}>
            <CardHeader>
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setPreviewing({ title: template.displayName, name: template.name })}
                    className="shrink-0 overflow-hidden rounded border border-gray-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                    aria-label={`Ampliar a pré-visualização de ${template.displayName}`}
                  >
                    <TemplateThumb
                      name={template.name}
                      displayName={template.displayName}
                      colors={template.colors}
                      className="h-20 w-14"
                    />
                  </button>
                  <div className="min-w-0">
                    <CardTitle className="break-words text-lg">{template.displayName}</CardTitle>
                    <p className="break-all text-xs text-gray-500">{template.name}</p>
                  </div>
                </div>
                {template.isDefault && (
                  <Star className="h-5 w-5 shrink-0 text-yellow-500 fill-yellow-500" />
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-gray-600 line-clamp-2">
                {template.description || 'Sem descrição'}
              </p>

              {/* Cores */}
              {template.colors && template.colors.length > 0 && (
                <div className="flex gap-1">
                  {template.colors.slice(0, 5).map((color: string, i: number) => (
                    <div
                      key={i}
                      className="w-6 h-6 rounded border border-gray-200"
                      style={{ backgroundColor: color }}
                      title={color}
                    />
                  ))}
                </div>
              )}

              {/* Ações */}
              <div className="flex flex-wrap gap-2 pt-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPreviewing({ title: template.displayName, name: template.name })}
                  className="h-10 gap-1 sm:h-9"
                >
                  <Eye className="h-3 w-3" />
                  Pré-visualizar
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleEdit(template)}
                  className="h-10 gap-1 sm:h-9"
                >
                  <Edit2 className="h-3 w-3" />
                  Editar
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => toggleActiveMutation.mutate(template.id)}
                  className="h-10 gap-1 sm:h-9"
                >
                  {template.isActive ? (
                    <>
                      <EyeOff className="h-3 w-3" />
                      Desativar
                    </>
                  ) : (
                    <>
                      <Eye className="h-3 w-3" />
                      Ativar
                    </>
                  )}
                </Button>

                {!template.isDefault && template.isActive && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setDefaultMutation.mutate(template.id)}
                    className="h-10 gap-1 sm:h-9"
                  >
                    <Star className="h-3 w-3" />
                    Padrão
                  </Button>
                )}

                {!template.isDefault && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDelete(template.id, template.displayName)}
                    className="h-10 gap-1 text-red-600 hover:text-red-700 sm:h-9"
                  >
                    <Trash2 className="h-3 w-3" />
                    Deletar
                  </Button>
                )}
              </div>

              {/* Status */}
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className={`px-2 py-1 rounded-full ${
                  template.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'
                }`}>
                  {template.isActive ? 'Ativo' : 'Inativo'}
                </span>
                {template.category && (
                  <span className="px-2 py-1 rounded-full bg-blue-100 text-blue-700 capitalize">
                    {template.category}
                  </span>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {previewing && (
        <TemplatePreviewDialog
          title={previewing.title}
          name={previewing.name}
          html={previewing.html}
          onClose={() => setPreviewing(null)}
        />
      )}

      {templates && templates.length === 0 && (
        <Card>
          <CardContent className="py-12 text-center">
            <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">Nenhum template encontrado</h3>
            <p className="text-gray-600 mb-4">Comece criando seu primeiro template de convite</p>
            <Button onClick={() => setShowEditor(true)} className="gap-2">
              <Plus className="h-4 w-4" />
              Criar Primeiro Template
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

