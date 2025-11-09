'use client';

import { useState, useEffect } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Camera, CheckCircle2, XCircle, Heart, Home } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import Link from 'next/link';
import LogoImage from 'next/image';
import './scanner-styles.css';

export default function PublicScanInvitePage() {
  const router = useRouter();
  const [scanning, setScanning] = useState(false);
  const [scanner, setScanner] = useState<Html5QrcodeScanner | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [initializing, setInitializing] = useState(false);

  useEffect(() => {
    // Cleanup ao desmontar o componente
    return () => {
      if (scanner) {
        scanner.clear().catch(console.error);
      }
    };
  }, [scanner]);

  const startScanning = async () => {
    try {
      setError(null);
      setInitializing(true);
      setScanning(true);

      console.log('🎥 Iniciando scanner de QR Code...');

      // Verificar se o navegador suporta getUserMedia
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Seu navegador não suporta acesso à câmera. Tente usar Chrome, Firefox ou Safari.');
      }

      // Solicitar permissão de câmera explicitamente
      console.log('🔐 Solicitando permissão de câmera...');
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        console.log('✅ Permissão de câmera concedida!');
        // Parar o stream temporário (html5-qrcode vai criar o seu próprio)
        stream.getTracks().forEach(track => track.stop());
      } catch (permError) {
        console.error('❌ Erro ao solicitar permissão:', permError);
        throw new Error('Permissão de câmera negada. Por favor, permita o acesso à câmera nas configurações do navegador.');
      }

      console.log('📹 Inicializando visualização da câmera...');

      const html5QrcodeScanner = new Html5QrcodeScanner(
        'qr-reader',
        {
          fps: 30, // Aumentar para 30 FPS para melhor detecção
          qrbox: 250, // Simplificar (aceita número ou objeto)
          aspectRatio: 1.777778, // 16:9 para melhor área de scan
          showTorchButtonIfSupported: true,
          // Configurações otimizadas para detecção
          videoConstraints: {
            facingMode: 'environment', // Câmera traseira em mobile
            width: { min: 640, ideal: 1920, max: 1920 },
            height: { min: 480, ideal: 1080, max: 1080 }
          },
          rememberLastUsedCamera: true,
          showZoomSliderIfSupported: true,
          defaultZoomValueIfSupported: 2,
          // Configurações de decodificação
          formatsToSupport: undefined, // Todos os formatos
          experimentalFeatures: {
            useBarCodeDetectorIfSupported: true // Usar API nativa se disponível
          }
        },
        /* verbose= */ true, // Ativar logs para debug
      );

      html5QrcodeScanner.render(
        (decodedText, decodedResult) => {
          console.log('🎉🎉🎉 QR Code detectado com SUCESSO!');
          console.log('📝 Texto decodificado:', decodedText);
          console.log('📊 Resultado:', decodedResult);
          
          // Vibrar se disponível (feedback tátil)
          if (navigator.vibrate) {
            navigator.vibrate(200);
          }
          
          // Sucesso ao ler QR Code
          toast.success('QR Code lido com sucesso!', {
            description: 'Redirecionando para validação...',
            duration: 2000,
          });
          
          html5QrcodeScanner.clear().catch(console.error);
          setScanning(false);
          setInitializing(false);

          // Extrair token da URL
          try {
            const url = new URL(decodedText);
            const pathParts = url.pathname.split('/');
            const token = pathParts[pathParts.length - 1];

            console.log('🔑 Token extraído da URL:', token);
            // Redirecionar para página de validação
            setTimeout(() => router.push(`/validate-invite/${token}`), 500);
          } catch (error) {
            console.log('🔑 Não é URL, usando texto direto como token:', decodedText);
            // Se não for uma URL válida, assumir que é o token direto
            setTimeout(() => router.push(`/validate-invite/${decodedText}`), 500);
          }
        },
        (errorMessage) => {
          // Apenas logar erros que não sejam de "nenhum código encontrado"
          if (!errorMessage.includes('No MultiFormat Readers') && 
              !errorMessage.includes('NotFoundException')) {
            console.log('⚠️ Erro de scan:', errorMessage);
          }
        },
      );

      // Aguardar um pouco para o vídeo inicializar
      setTimeout(() => {
        setInitializing(false);
        console.log('✅ Scanner inicializado com sucesso! Preview da câmera deve estar visível.');
      }, 2000);

      setScanner(html5QrcodeScanner);
    } catch (err: any) {
      console.error('❌ Erro ao iniciar scanner:', err);
      setError(err.message || 'Erro ao acessar a câmera');
      setScanning(false);
      setInitializing(false);
      toast.error(err.message || 'Erro ao acessar a câmera');
    }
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
    <div className="min-h-screen bg-gradient-to-b from-pink-50 to-white">
      {/* Header/Nav */}
      <header className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2">
              <LogoImage
                src="/images/logo.svg"
                alt="Te Convidei"
                width={200}
                height={40}
                priority
              />
            </Link>
            <div className="flex items-center gap-4">
              <Link href="/" className="text-gray-600 hover:text-primary transition-colors">
                <Home className="h-5 w-5" />
              </Link>
              <Link href="/auth/login">
                <Button variant="outline" size="sm">
                  Entrar
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="space-y-6">
          {/* Title */}
          <div className="text-center">
            <h1 className="text-4xl font-bold font-serif mb-3 text-gray-900">
              Validar Convite
            </h1>
            <p className="text-lg text-gray-600">
              Escaneie o QR Code do seu convite para confirmar sua presença
            </p>
          </div>

          {/* Instructions Card */}
          <Card className="bg-gradient-to-r from-primary/10 to-primary/5 border-primary/20">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Camera className="h-5 w-5" />
                Como funciona
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ol className="list-decimal list-inside space-y-3 text-gray-700">
                <li className="pl-2">Clique no botão <strong>"Iniciar Scanner"</strong> abaixo</li>
                <li className="pl-2">Permita o acesso à câmera quando solicitado pelo navegador</li>
                <li className="pl-2">
                  Aponte a câmera para o <strong>QR Code</strong> do convite que você recebeu
                </li>
                <li className="pl-2">O sistema validará automaticamente seu convite</li>
                <li className="pl-2">
                  Você verá os detalhes do evento e poderá confirmar sua presença
                </li>
              </ol>
            </CardContent>
          </Card>

          {/* Scanner Card */}
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Scanner de QR Code</span>
                {scanning && (
                  <Badge variant="default" className="animate-pulse">
                    <Camera className="h-3 w-3 mr-1" />
                    Escaneando...
                  </Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Exibir erro se houver */}
              {error && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
                  <div className="flex items-start gap-3">
                    <XCircle className="h-5 w-5 text-red-600 mt-0.5 shrink-0" />
                    <div className="flex-1">
                      <h4 className="font-semibold text-red-800 mb-1">Erro ao acessar câmera</h4>
                      <p className="text-sm text-red-700">{error}</p>
                      <div className="mt-3 text-xs text-red-600">
                        <strong>Possíveis soluções:</strong>
                        <ul className="list-disc list-inside mt-1 space-y-1">
                          <li>Verifique se você deu permissão para acessar a câmera</li>
                          <li>Recarregue a página e tente novamente</li>
                          <li>Verifique se outro app não está usando a câmera</li>
                          <li>Tente usar um navegador diferente (Chrome, Firefox, Safari)</li>
                        </ul>
                      </div>
                      <Button
                        onClick={() => window.location.reload()}
                        variant="outline"
                        size="sm"
                        className="mt-3"
                      >
                        Recarregar Página
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {!scanning && !error && (
                <div className="text-center py-16">
                  <div className="mx-auto mb-6 w-24 h-24 bg-gradient-to-br from-primary/20 to-primary/10 rounded-full flex items-center justify-center">
                    <Camera className="h-12 w-12 text-primary" />
                  </div>
                  <p className="text-gray-600 mb-8 text-lg">
                    Clique no botão abaixo para ativar a câmera do seu dispositivo
                  </p>
                  <Button onClick={startScanning} size="lg" className="px-8">
                    <Camera className="h-5 w-5 mr-2" />
                    Iniciar Scanner
                  </Button>
                  <p className="text-sm text-gray-500 mt-4">
                    Funciona em smartphones, tablets e computadores com câmera
                  </p>
                </div>
              )}

              {!scanning && error && (
                <div className="text-center py-8">
                  <Button onClick={startScanning} size="lg" className="px-8">
                    <Camera className="h-5 w-5 mr-2" />
                    Tentar Novamente
                  </Button>
                </div>
              )}

              {scanning && (
                <>
                  <div className="bg-gray-900 rounded-xl p-4 relative">
                    {initializing && (
                      <div className="absolute inset-0 flex items-center justify-center bg-gray-900 rounded-xl z-10">
                        <div className="text-center text-white space-y-4">
                          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-white mx-auto"></div>
                          <p className="text-lg font-semibold">Inicializando câmera...</p>
                          <p className="text-sm text-gray-300">Aguarde alguns segundos</p>
                        </div>
                      </div>
                    )}
                    <div
                      id="qr-reader"
                      className="w-full mx-auto"
                      style={{ minHeight: '400px' }}
                    ></div>
                  </div>

                  {!initializing && (
                    <div className="flex justify-center gap-4 mt-6">
                      <Button onClick={stopScanning} variant="outline" size="lg">
                        <XCircle className="h-5 w-5 mr-2" />
                        Pausar Scanner
                      </Button>
                    </div>
                  )}

                  <div className="text-center mt-4 space-y-2">
                    {initializing ? (
                      <>
                        <p className="text-sm text-gray-600">
                          ⏳ <strong>Carregando preview da câmera...</strong>
                        </p>
                        <p className="text-xs text-gray-500">
                          A visualização da câmera aparecerá em breve
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="text-sm text-green-600 font-semibold">
                          ✅ Câmera ativa! Aponte para o QR Code
                        </p>
                        <p className="text-xs text-gray-500">
                          O scanner detectará automaticamente o código
                        </p>
                        <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                          <p className="text-xs font-semibold text-blue-800 mb-2">💡 Dicas para melhor detecção:</p>
                          <ul className="text-xs text-blue-700 space-y-1 text-left">
                            <li>• Mantenha o QR Code dentro do quadrado verde</li>
                            <li>• Certifique-se que o QR Code está nítido (não tremido)</li>
                            <li>• Boa iluminação ajuda muito</li>
                            <li>• Distância ideal: 20-30cm da câmera</li>
                            <li>• Se não detectar em 3s, mova mais perto ou longe</li>
                          </ul>
                        </div>
                      </>
                    )}
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          {/* Tips Card */}
          <Card className="bg-gradient-to-br from-gray-50 to-white border-gray-200">
            <CardContent className="pt-6">
              <h3 className="font-semibold mb-4 flex items-center gap-2 text-lg">
                💡 Dicas para melhor leitura
              </h3>
              <ul className="space-y-3 text-sm text-gray-700">
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5 shrink-0" />
                  <span>
                    <strong>Iluminação:</strong> Certifique-se de estar em um local bem iluminado
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5 shrink-0" />
                  <span>
                    <strong>Estabilidade:</strong> Mantenha o QR Code estável e centralizado na câmera
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5 shrink-0" />
                  <span>
                    <strong>Distância:</strong> Aproxime ou afaste a câmera até o QR Code ficar nítido
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5 shrink-0" />
                  <span>
                    <strong>Compatibilidade:</strong> Funciona com QR Codes impressos ou em telas de celular
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <XCircle className="h-5 w-5 text-red-600 mt-0.5 shrink-0" />
                  <span>
                    <strong>QR Code danificado?</strong> Entre em contato com os noivos para obter um novo convite
                  </span>
                </li>
              </ul>
            </CardContent>
          </Card>

          {/* Help Section */}
          <Card className="border-primary/30 bg-primary/5">
            <CardContent className="pt-6">
              <div className="flex items-start gap-4">
                <div className="p-3 bg-primary/10 rounded-lg">
                  <Heart className="h-6 w-6 text-primary" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold mb-2">Precisa de ajuda?</h3>
                  <p className="text-sm text-gray-700 mb-3">
                    Se você está com dificuldades para escanear seu convite ou não recebeu o QR Code,
                    entre em contato diretamente com os noivos.
                  </p>
                  <p className="text-xs text-gray-600">
                    Você também pode acessar manualmente digitando o código do convite na página de validação.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t bg-white mt-12">
        <div className="container mx-auto px-4 py-8">
          <div className="text-center text-gray-600 text-sm">
            <p className="mb-2">
              Feito com <Heart className="h-4 w-4 inline text-red-500" /> por <strong>Te Convidei</strong>
            </p>
            <p className="text-xs text-gray-500">
              Plataforma completa para organização de casamentos
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}

