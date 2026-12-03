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
        qrbox: { width: 250, height: 250 },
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
        <h1 className="font-display text-3xl leading-tight text-ink sm:text-4xl mb-2">Scanner QR Code</h1>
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
          <ol className="list-decimal list-inside space-y-2 text-ink-soft">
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
            <div className="text-center py-12">
              <div className="mx-auto mb-6 w-20 h-20 bg-blush-soft rounded-full flex items-center justify-center">
                <Camera className="h-10 w-10 text-brand" />
              </div>
              <p className="text-ink-soft mb-6">
                Clique no botão abaixo para ativar a câmera
              </p>
              <Button onClick={startScanning} size="lg">
                <Camera className="h-5 w-5 mr-2" />
                Iniciar Scanner
              </Button>
            </div>
          )}

          {scanning && (
            <>
              <div
                id="qr-reader"
                className="w-full max-w-md mx-auto border-2 border-brand/40 rounded-lg overflow-hidden"
              ></div>
              <div className="flex justify-center gap-4">
                <Button onClick={stopScanning} variant="outline">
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
          <div className="grid grid-cols-3 gap-4 text-center">
            <div className="space-y-2">
              <div className="text-3xl font-bold text-green-600">-</div>
              <p className="text-sm text-ink-soft">Confirmados</p>
            </div>
            <div className="space-y-2">
              <div className="text-3xl font-bold text-brand">-</div>
              <p className="text-sm text-ink-soft">Aguardando</p>
            </div>
            <div className="space-y-2">
              <div className="text-3xl font-bold text-ink-soft/60">-</div>
              <p className="text-sm text-ink-soft">Total</p>
            </div>
          </div>
          <p className="text-xs text-ink-soft/80 text-center mt-4">
            Estatísticas em tempo real dos check-ins
          </p>
        </CardContent>
      </Card>

      {/* Tips Card */}
      <Card className="bg-paper border-hairline/70">
        <CardContent className="pt-6">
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

