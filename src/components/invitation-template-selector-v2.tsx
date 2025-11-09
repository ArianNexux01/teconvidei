'use client';

import { Card, CardContent, CardDescription } from '@/components/ui/card';
import { Check } from 'lucide-react';

interface Template {
  id: string;
  name: string;
  description: string;
  preview: string;
  colors: string[];
  tags: string[];
}

const templates: Template[] = [
  {
    id: 'floral-elegante',
    name: 'Floral Elegante',
    description: 'Design sofisticado com flores, borboletas e tipografia elegante',
    preview: '🦋🌸',
    colors: ['#f5f1e8', '#c4b5a0', '#8b7355'],
    tags: ['Romântico', 'Clássico', 'Flores'],
  },
  {
    id: 'rustico',
    name: 'Rústico',
    description: 'Estilo campo com texturas de madeira e tons terrosos',
    preview: '🌿🪵',
    colors: ['#f4ebe0', '#8b6f47', '#5a4a3a'],
    tags: ['Rústico', 'Natural', 'Campo'],
  },
  {
    id: 'classico',
    name: 'Clássico Sofisticado',
    description: 'Preto e dourado com ornamentos clássicos e monograma',
    preview: '✨💛',
    colors: ['#1a1a1a', '#d4af37', '#b8945f'],
    tags: ['Luxo', 'Elegante', 'Formal'],
  },
  {
    id: 'moderno',
    name: 'Moderno',
    description: 'Design assimétrico com cores vibrantes e layout contemporâneo',
    preview: '🎨🌊',
    colors: ['#00b894', '#00cec9', '#2d3436'],
    tags: ['Moderno', 'Colorido', 'Jovem'],
  },
  {
    id: 'botanico',
    name: 'Botânico',
    description: 'Verde natureza com folhas e elementos orgânicos',
    preview: '🌱🍃',
    colors: ['#e8f5e9', '#66bb6a', '#2e7d32'],
    tags: ['Natural', 'Verde', 'Orgânico'],
  },
];

interface InvitationTemplateSelectorProps {
  selectedTemplate?: string;
  onTemplateSelect: (templateId: string) => void;
}

export function InvitationTemplateSelectorV2({
  selectedTemplate = 'floral-elegante',
  onTemplateSelect,
}: InvitationTemplateSelectorProps) {
  return (
    <div className="w-full">
      <div className="mb-4">
        <h3 className="text-lg font-semibold mb-2">Escolha o Modelo do Convite</h3>
        <p className="text-sm text-gray-600">
          Selecione o design que melhor representa o estilo do seu casamento
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {templates.map((template) => {
          const isSelected = selectedTemplate === template.id;

          return (
            <Card
              key={template.id}
              className={`cursor-pointer transition-all duration-200 hover:shadow-lg ${
                isSelected
                  ? 'ring-2 ring-pink-500 shadow-lg'
                  : 'hover:border-pink-300'
              }`}
              onClick={() => onTemplateSelect(template.id)}
            >
              <CardContent className="p-4">
                {/* Preview / Ícone */}
                <div className="relative mb-3">
                  <div
                    className={`w-full h-32 rounded-lg flex items-center justify-center text-6xl ${
                      isSelected ? 'bg-pink-50' : 'bg-gray-50'
                    }`}
                  >
                    {template.preview}
                  </div>
                  
                  {/* Badge de selecionado */}
                  {isSelected && (
                    <div className="absolute top-2 right-2 w-8 h-8 bg-pink-500 rounded-full flex items-center justify-center shadow-lg">
                      <Check className="w-5 h-5 text-white" />
                    </div>
                  )}
                </div>

                {/* Nome do template */}
                <h4 className="font-semibold text-lg mb-1">{template.name}</h4>

                {/* Descrição */}
                <CardDescription className="text-sm mb-3">
                  {template.description}
                </CardDescription>

                {/* Paleta de cores */}
                <div className="flex gap-2 mb-3">
                  {template.colors.map((color, index) => (
                    <div
                      key={index}
                      className="w-6 h-6 rounded-full border border-gray-200 shadow-sm"
                      style={{ backgroundColor: color }}
                      title={color}
                    />
                  ))}
                </div>

                {/* Tags */}
                <div className="flex flex-wrap gap-1">
                  {template.tags.map((tag, index) => (
                    <span
                      key={index}
                      className={`text-xs px-2 py-1 rounded-full ${
                        isSelected
                          ? 'bg-pink-100 text-pink-700'
                          : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Legenda */}
      <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
        <div className="flex items-start gap-2">
          <div className="text-2xl">💡</div>
          <div className="flex-1">
            <p className="text-sm text-blue-900 font-medium mb-1">
              Dica: Designs Profissionais Estilo Canva
            </p>
            <p className="text-xs text-blue-700">
              Todos os templates foram cuidadosamente desenhados com tipografia elegante, 
              ornamentos decorativos e layouts profissionais. Você pode alternar entre os 
              modelos a qualquer momento!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

