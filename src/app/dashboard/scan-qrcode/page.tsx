'use client';

import { useState, useEffect } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Camera, CheckCircle2, XCircle, Users } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

export default function ScanQRCodePage() {
  const router = useRouter();
  const [scanning, setScanning] = useState(false);
  const [scanner, setScanner] = useState<Html5QrcodeScanner | null>(null);

  useEffect(() => {
    // Cleanup ao desmontar o componente
    return () => {
      if (scanner) {
        scanner.clear().catch(console.error);
      }
    };
  }, [scanner]);

  const startScanning = () => {
    setScanning(true);

    const html5QrcodeScanner = new Html5QrcodeScanner(
      'qr-reader',
      {
        fps: 10,
        // Caixa de leitura proporcional ao vídeo, para caber em ecrãs estreitos
        qrbox: (width: number, height: number) => {
          const size = Math.max(150, Math.min(250, Math.floor(Math.min(width, height) * 0.75)));
          return { width: size, height: size };
        },
        aspectRatio: 1.0,
        showTorchButtonIfSupported: true,
      },
      /* verbose= */ false,
    );

    html5QrcodeScanner.render(
      (decodedText, decodedResult) => {
        // Sucesso ao ler QR Code
        toast.success('QR Code lido com sucesso!');
        html5QrcodeScanner.clear();
        setScanning(false);

        // Extrair token da URL
        try {
          const url = new URL(decodedText);
          const pathParts = url.pathname.split('/');
          const token = pathParts[pathParts.length - 1];

          // Redirecionar para página de validação
          router.push(`/validate-invite/${token}`);
        } catch (error) {
          // Se não for uma URL válida, assumir que é o token direto
          router.push(`/validate-invite/${decodedText}`);
        }
      },
      (errorMessage) => {
        // Erro ao ler QR Code (ignorar, pois acontece continuamente)
        // console.log(errorMessage);
      },
    );

    setScanner(html5QrcodeScanner);
  };

  const stopScanning = () => {
    if (scanner) {
      scanner.clear().then(() => {
        setScanning(false);
        setScanner(null);
        toast.info('Scanner pausado');
      });
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="font-display text-2xl leading-tight text-ink sm:text-4xl mb-1 sm:mb-2">Scanner QR Code</h1>
        <p className="text-ink-soft">
          Escaneie o QR Code dos convites para validar a entrada dos convidados
        </p>
      </div>

      {/* Instructions Card */}
      <Card className="bg-blush-soft border-blush-deep/60">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Camera className="h-5 w-5" />
            Como usar
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="list-decimal list-inside space-y-2 text-sm text-ink-soft sm:text-base">
            <li>Clique no botão "Iniciar Scanner" abaixo</li>
            <li>Permita o acesso à câmera quando solicitado</li>
            <li>
              Aponte a câmera para o QR Code do convite impresso ou no celular
              do convidado
            </li>
            <li>O sistema validará automaticamente o convite</li>
            <li>
              Você poderá confirmar a entrada ou verificar o status do convidado
            </li>
          </ol>
        </CardContent>
      </Card>

      {/* Scanner Card */}
      <Card>
        <CardHeader>
          <CardTitle>Câmera</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {!scanning && (
            <div className="text-center py-6 sm:py-12">
              <div className="mx-auto mb-6 w-20 h-20 bg-blush-soft rounded-full flex items-center justify-center">
                <Camera className="h-10 w-10 text-brand" />
              </div>
              <p className="text-ink-soft mb-6">
                Clique no botão abaixo para ativar a câmera
              </p>
              <Button onClick={startScanning} size="lg" className="w-full sm:w-auto">
                <Camera className="h-5 w-5 mr-2" />
                Iniciar Scanner
              </Button>
            </div>
          )}

          {scanning && (
            <>
              <div
                id="qr-reader"
                className="w-full max-w-md mx-auto border-2 border-brand/40 rounded-lg overflow-hidden [&_video]:!h-auto [&_video]:!w-full [&_img]:inline-block"
              ></div>
              <div className="flex flex-wrap justify-center gap-4">
                <Button onClick={stopScanning} variant="outline" className="w-full sm:w-auto">
                  Pausar Scanner
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Stats Card (Opcional - pode ser expandido futuramente) */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Status de Hoje
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-2 text-center sm:gap-4">
            <div className="min-w-0 space-y-1 sm:space-y-2">
              <div className="text-2xl font-bold sm:text-3xl text-green-600">-</div>
              <p className="truncate text-xs text-ink-soft sm:text-sm">Confirmados</p>
            </div>
            <div className="min-w-0 space-y-1 sm:space-y-2">
              <div className="text-2xl font-bold sm:text-3xl text-brand">-</div>
              <p className="truncate text-xs text-ink-soft sm:text-sm">Aguardando</p>
            </div>
            <div className="min-w-0 space-y-1 sm:space-y-2">
              <div className="text-2xl font-bold sm:text-3xl text-ink-soft/60">-</div>
              <p className="truncate text-xs text-ink-soft sm:text-sm">Total</p>
            </div>
          </div>
          <p className="text-xs text-ink-soft/80 text-center mt-4">
            Estatísticas em tempo real dos check-ins
          </p>
        </CardContent>
      </Card>

      {/* Tips Card */}
      <Card className="bg-paper border-hairline/70">
        <CardContent className="pt-4 sm:pt-6">
          <h3 className="font-semibold mb-3 flex items-center gap-2">
            💡 Dicas
          </h3>
          <ul className="space-y-2 text-sm text-ink-soft">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 text-green-600 mt-0.5 shrink-0" />
              <span>Certifique-se de ter boa iluminação no ambiente</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 text-green-600 mt-0.5 shrink-0" />
              <span>
                Mantenha o QR Code estável e centralizado na câmera
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 text-green-600 mt-0.5 shrink-0" />
              <span>
                O scanner funciona tanto com QR Codes impressos quanto em telas
                de celular
              </span>
            </li>
            <li className="flex items-start gap-2">
              <XCircle className="h-4 w-4 text-red-600 mt-0.5 shrink-0" />
              <span>
                Se o QR Code estiver danificado ou ilegível, use a validação
                manual
              </span>
            </li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}

