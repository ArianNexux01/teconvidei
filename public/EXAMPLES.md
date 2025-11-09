# 🖼️ Exemplos de Uso de Imagens

## 📍 Estrutura Criada

```
public/
├── images/          # ✅ Imagens gerais
│   └── logo.svg     # ✅ Logo já criado
├── icons/           # Favicons e ícones
├── vendors/         # Fotos de fornecedores
└── gallery/         # Galeria de fotos do casamento
```

## 💡 Exemplos Práticos

### 1. **Logo no Navbar** (Já implementado em `/app/page.tsx`)

```tsx
import Image from 'next/image';

<Image 
  src="/images/logo.svg" 
  alt="Casamento.app" 
  width={160}
  height={48}
  priority  // Carrega primeiro
/>
```

### 2. **Foto de Perfil de Fornecedor**

```tsx
// Salvar em: public/vendors/vendor-123.jpg

import Image from 'next/image';

<Image
  src="/vendors/vendor-123.jpg"
  alt="Nome do Fornecedor"
  width={300}
  height={300}
  className="rounded-full object-cover"
/>
```

### 3. **Galeria de Fotos**

```tsx
// Salvar em: public/gallery/photo-1.jpg

import Image from 'next/image';

<div className="grid grid-cols-3 gap-4">
  {[1, 2, 3, 4, 5, 6].map((num) => (
    <div key={num} className="relative aspect-square">
      <Image
        src={`/gallery/photo-${num}.jpg`}
        alt={`Foto ${num}`}
        fill
        className="object-cover rounded-lg"
      />
    </div>
  ))}
</div>
```

### 4. **Background Hero Section**

```tsx
<div 
  className="h-96 bg-cover bg-center"
  style={{ backgroundImage: "url('/images/wedding-hero.jpg')" }}
>
  <div className="bg-black/40 h-full flex items-center justify-center">
    <h1 className="text-white text-4xl">Bem-vindos!</h1>
  </div>
</div>
```

### 5. **Avatar Padrão (Placeholder)**

```tsx
// Se não tiver foto, usar placeholder
const userPhoto = user.photo || '/images/default-avatar.png';

<Image
  src={userPhoto}
  alt={user.name}
  width={40}
  height={40}
  className="rounded-full"
/>
```

### 6. **Upload de Fotos (Exemplo para Fornecedor)**

```tsx
'use client';

import { useState } from 'react';

export default function UploadPhoto() {
  const [preview, setPreview] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div>
      <input 
        type="file" 
        accept="image/*"
        onChange={handleFileChange}
      />
      {preview && (
        <img src={preview} alt="Preview" className="mt-4 w-32 h-32 object-cover rounded" />
      )}
    </div>
  );
}
```

### 7. **Favicon (Ícone do Site)**

```tsx
// Em app/layout.tsx

export const metadata = {
  title: 'Casamento.app',
  icons: {
    icon: '/icons/favicon.ico',
    apple: '/icons/apple-touch-icon.png',
  },
};
```

### 8. **Imagem Responsiva com srcSet**

```tsx
<Image
  src="/images/hero.jpg"
  alt="Hero"
  width={1920}
  height={1080}
  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
  priority
/>
```

## 🎨 Dicas de Otimização

### Next.js Image Component Benefícios:
- ✅ Lazy loading automático
- ✅ Redimensionamento automático
- ✅ Otimização de formatos (WebP)
- ✅ Placeholder blur
- ✅ Previne layout shift

### Tamanhos Recomendados:
- **Logo**: 200x60px (SVG preferível)
- **Avatar**: 200x200px
- **Capa**: 1920x1080px
- **Thumbnail**: 400x400px
- **Gallery**: 1200x800px

## 📦 Onde Colocar Cada Tipo de Imagem

| Tipo | Pasta | Exemplo |
|------|-------|---------|
| Logo, Hero | `/images/` | `logo.svg`, `hero.jpg` |
| Favicon | `/icons/` | `favicon.ico` |
| Fornecedor | `/vendors/` | `vendor-123.jpg` |
| Galeria | `/gallery/` | `photo-001.jpg` |
| Temp/Upload | Backend S3/MinIO | Via API |

## 🔒 Uploads de Usuários

Para uploads de usuários (fotos de perfil, galeria), use:
1. **MinIO** (S3-compatible) - Já configurado no docker-compose
2. **Backend API** - Endpoint para upload
3. **Retornar URL** - Frontend exibe via URL

```tsx
// Exemplo de upload via API
const uploadPhoto = async (file: File) => {
  const formData = new FormData();
  formData.append('photo', file);
  
  const response = await api.post('/upload/photo', formData);
  return response.data.url; // URL do MinIO
};
```

## 🌐 URLs Externas

Para imagens externas (ex: fotos de fornecedores de URLs):

```tsx
// next.config.js
module.exports = {
  images: {
    domains: ['exemplo.com', 'cdn.exemplo.com'],
  },
};

// Usar normalmente
<Image
  src="https://exemplo.com/foto.jpg"
  alt="Foto externa"
  width={400}
  height={300}
/>
```

