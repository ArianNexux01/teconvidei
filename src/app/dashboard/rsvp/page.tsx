'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { Heart, Check, X } from 'lucide-react';

export default function RSVPPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState<'ACCEPTED' | 'DECLINED' | null>(null);
  const [guestsCount, setGuestsCount] = useState(1);
  const [dietaryRestrictions, setDietaryRestrictions] = useState('');
  const [message, setMessage] = useState('');

  // TODO: Fetch current invitation data
  const invitation = {
    id: '1',
    maxGuests: 2,
    currentResponse: 'PENDING', // PENDING, ACCEPTED, DECLINED
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!response) {
      toast({
        title: 'Selecione uma opção',
        description: 'Por favor, confirme se poderá comparecer',
        variant: 'destructive',
      });
      return;
    }

    setLoading(true);

    try {
      // TODO: Call API to save RSVP
      // await api.post('/rsvp', { response, guestsCount, dietaryRestrictions, message });
      
      toast({
        title: 'Confirmação enviada!',
        description: response === 'ACCEPTED' 
          ? 'Sua presença foi confirmada com sucesso'
          : 'Sua resposta foi registrada',
      });
      
      router.push('/dashboard/my-invitation');
    } catch (error: any) {
      toast({
        title: 'Erro',
        description: error.response?.data?.message || 'Erro ao salvar confirmação',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <div className="text-center">
        <Heart className="h-12 w-12 text-primary mx-auto mb-4" />
        <h1 className="text-3xl font-bold font-serif mb-2">Confirmar Presença</h1>
        <p className="text-gray-600">
          Por favor, confirme sua presença até [data limite]
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Sua Resposta</CardTitle>
          <CardDescription>
            Conte aos noivos se você poderá comparecer ao casamento
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Response Selection */}
            <div className="grid grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setResponse('ACCEPTED')}
                className={`p-6 border-2 rounded-lg transition-all ${
                  response === 'ACCEPTED'
                    ? 'border-green-500 bg-green-50'
                    : 'border-gray-200 hover:border-green-300'
                }`}
              >
                <Check className={`h-8 w-8 mx-auto mb-2 ${
                  response === 'ACCEPTED' ? 'text-green-500' : 'text-gray-400'
                }`} />
                <p className="font-semibold">Sim, Eu Vou!</p>
              </button>

              <button
                type="button"
                onClick={() => setResponse('DECLINED')}
                className={`p-6 border-2 rounded-lg transition-all ${
                  response === 'DECLINED'
                    ? 'border-red-500 bg-red-50'
                    : 'border-gray-200 hover:border-red-300'
                }`}
              >
                <X className={`h-8 w-8 mx-auto mb-2 ${
                  response === 'DECLINED' ? 'text-red-500' : 'text-gray-400'
                }`} />
                <p className="font-semibold">Não Poderei Ir</p>
              </button>
            </div>

            {/* Additional Info for ACCEPTED */}
            {response === 'ACCEPTED' && (
              <>
                <div>
                  <Label htmlFor="guestsCount">
                    Quantas pessoas irão? (máximo: {invitation.maxGuests})
                  </Label>
                  <Input
                    id="guestsCount"
                    type="number"
                    min="1"
                    max={invitation.maxGuests}
                    value={guestsCount}
                    onChange={(e) => setGuestsCount(Number(e.target.value))}
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="dietaryRestrictions">
                    Restrições Alimentares (opcional)
                  </Label>
                  <Textarea
                    id="dietaryRestrictions"
                    placeholder="Ex: vegetariano, alergia a frutos do mar..."
                    value={dietaryRestrictions}
                    onChange={(e) => setDietaryRestrictions(e.target.value)}
                    rows={3}
                  />
                </div>
              </>
            )}

            {/* Message */}
            <div>
              <Label htmlFor="message">
                Mensagem para os Noivos (opcional)
              </Label>
              <Textarea
                id="message"
                placeholder="Deixe uma mensagem carinhosa para os noivos..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={4}
              />
            </div>

            {/* Submit */}
            <div className="flex gap-3">
              <Button
                type="submit"
                disabled={!response || loading}
                className="flex-1"
              >
                {loading ? 'Enviando...' : 'Confirmar Resposta'}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => router.back()}
              >
                Voltar
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Info Card */}
      <Card className="bg-primary/5 border-primary/20">
        <CardContent className="py-6">
          <p className="text-sm text-gray-600 text-center">
            💕 <strong>Importante:</strong> Se você mudar de ideia, pode voltar aqui e 
            atualizar sua resposta a qualquer momento antes da data limite.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

