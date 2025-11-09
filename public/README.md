# 📁 Public Assets

Esta pasta contém todos os assets estáticos do projeto que são servidos diretamente pelo Next.js.

## 📂 Estrutura de Pastas

```
public/
├── images/          # Imagens gerais (logos, backgrounds, etc)
├── icons/           # Ícones e favicons
├── vendors/         # Fotos de perfil de fornecedores
└── gallery/         # Fotos da galeria de casamento
```

## 🖼️ Como Usar as Imagens

### 1. Com Next.js Image Component (Recomendado)
```tsx
import Image from 'next/image';

<Image 
  src="/images/logo.svg" 
  alt="Logo" 
  width={200} 
  height={50}
  priority
/>
```

### 2. Com tag img tradicional
```tsx
<img src="/images/logo.svg" alt="Logo" />
```

### 3. Background CSS
```tsx
<div style={{ backgroundImage: "url('/images/wedding-bg.jpg')" }} />
```

## 📝 Referências

- Sempre use caminhos começando com `/` (ex: `/images/logo.svg`)
- Todas as imagens nesta pasta são acessíveis publicamente
- Para otimização automática, use o componente `next/image`
- Mantenha as imagens organizadas nas subpastas correspondentes

## 🎨 Formatos Recomendados

- **Logos**: SVG ou PNG com transparência
- **Fotos**: JPG ou WebP
- **Ícones**: SVG
- **Favicon**: ICO ou PNG (múltiplos tamanhos)

