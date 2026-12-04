'use client';

import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Check } from 'lucide-react';

export interface InvitationTemplate {
  id: string;
  name: string;
  description: string;
  colors: {
    primary: string;
    secondary: string;
    accent: string;
  };
  style: string;
  preview: string;
}

export const INVITATION_TEMPLATES: InvitationTemplate[] = [
  {
    id: 'romantic',
    name: 'Romântico',
    description: 'Delicado e romântico com tons de rosa',
    colors: {
      primary: '#E91E63',
      secondary: '#FCE4EC',
      accent: '#F06292',
    },
    style: 'Elegante e clássico',
    preview: '💕',
  },
  {
    id: 'elegant',
    name: 'Elegante',
    description: 'Sofisticado com tons de azul escuro',
    colors: {
      primary: '#2C3E50',
      secondary: '#ECF0F1',
      accent: '#95A5A6',
    },
    style: 'Minimalista e sofisticado',
    preview: '🖤',
  },
  {
    id: 'modern',
    name: 'Moderno',
    description: 'Contemporâneo com verde água vibrante',
    colors: {
      primary: '#1ABC9C',
      secondary: '#E8F8F5',
      accent: '#16A085',
    },
    style: 'Fresco e moderno',
    preview: '✨',
  },
  {
    id: 'minimalist',
    name: 'Minimalista',
    description: 'Simples e clean em preto e branco',
    colors: {
      primary: '#000000',
      secondary: '#F5F5F5',
      accent: '#757575',
    },
    style: 'Limpo e minimalista',
    preview: '◼️',
  },
  {
    id: 'floral',
    name: 'Floral',
    description: 'Encantador com tons de roxo e flores',
    colors: {
      primary: '#8E44AD',
      secondary: '#F4ECF7',
      accent: '#AF7AC5',
    },
    style: 'Delicado e floral',
    preview: '🌸',
  },
];

interface Props {
  selectedTemplate: string;
  onSelectTemplate: (templateId: string) => void;
}

export function InvitationTemplateSelector({ selectedTemplate, onSelectTemplate }: Props) {
  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-lg font-semibold mb-2">Modelo do Convite</h3>
        <p className="text-sm text-gray-600">
          Escolha o design que melhor representa o estilo do seu casamento
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        {INVITATION_TEMPLATES.map((template) => {
          const isSelected = selectedTemplate === template.id;
          
          return (
            <Card
              key={template.id}
              className={`min-w-0 cursor-pointer transition-all hover:shadow-lg ${
                isSelected
                  ? 'ring-2 ring-primary border-primary'
                  : 'hover:border-gray-300'
              }`}
              onClick={() => onSelectTemplate(template.id)}
            >
              <div className="space-y-3 p-3 sm:p-4">
                {/* Preview Box */}
                <div
                  className="w-full h-24 sm:h-32 rounded-lg flex items-center justify-center text-3xl sm:text-4xl relative overflow-hidden"
                  style={{
                    background: `linear-gradient(135deg, ${template.colors.primary} 0%, ${template.colors.accent} 100%)`,
                  }}
                >
                  <span className="text-white drop-shadow-lg">
                    {template.preview}
                  </span>
                  
                  {/* Selected Badge */}
                  {isSelected && (
                    <div className="absolute top-2 right-2 bg-white rounded-full p-1">
                      <Check className="h-4 w-4 text-primary" />
                    </div>
                  )}
                </div>

                {/* Template Info */}
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-1 mb-1">
                    <h4 className="min-w-0 break-words font-semibold text-sm sm:text-base">{template.name}</h4>
                    {isSelected && (
                      <Badge variant="default" className="text-xs">
                        Selecionado
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-gray-600 mb-2">
                    {template.description}
                  </p>
                  <p className="text-xs text-gray-500 italic">
                    {template.style}
                  </p>
                </div>

                {/* Color Palette */}
                <div className="flex gap-1.5 pt-2 border-t sm:gap-2">
                  <div
                    className="w-6 h-6 rounded-full border-2 border-white shadow-sm"
                    style={{ backgroundColor: template.colors.primary }}
                    title="Cor primária"
                  />
                  <div
                    className="w-6 h-6 rounded-full border-2 border-white shadow-sm"
                    style={{ backgroundColor: template.colors.secondary }}
                    title="Cor secundária"
                  />
                  <div
                    className="w-6 h-6 rounded-full border-2 border-white shadow-sm"
                    style={{ backgroundColor: template.colors.accent }}
                    title="Cor de destaque"
                  />
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

