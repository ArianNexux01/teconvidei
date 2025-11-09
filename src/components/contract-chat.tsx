'use client';

import { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { vendorMessagesApi } from '@/lib/api-client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Send, MessageCircle } from 'lucide-react';
import { useAuth } from '@/contexts/auth-context';

interface Message {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: 'COUPLE' | 'VENDOR';
  message: string;
  createdAt: string;
}

interface ContractChatProps {
  contractId: string;
  isOpen?: boolean;
}

export function ContractChat({ contractId, isOpen = false }: ContractChatProps) {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [message, setMessage] = useState('');
  const [showChat, setShowChat] = useState(isOpen);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { data: messages = [], isLoading } = useQuery({
    queryKey: ['contract-messages', contractId],
    queryFn: async () => {
      const { data } = await vendorMessagesApi.getContractMessages(contractId);
      return data;
    },
    refetchInterval: showChat ? 5000 : false, // Poll every 5 seconds when open
    enabled: showChat,
  });

  const sendMutation = useMutation({
    mutationFn: (data: { contractId: string; message: string }) =>
      vendorMessagesApi.send(data),
    onSuccess: () => {
      setMessage('');
      queryClient.invalidateQueries({ queryKey: ['contract-messages', contractId] });
    },
    onError: (error: any) => {
      alert(error.response?.data?.message || 'Erro ao enviar mensagem');
    },
  });

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    
    sendMutation.mutate({
      contractId,
      message: message.trim(),
    });
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (messages.length > 0) {
      scrollToBottom();
    }
  }, [messages]);

  const formatTime = (date: string) => {
    return new Date(date).toLocaleString('pt-BR', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (!showChat) {
    return (
      <Button
        onClick={() => setShowChat(true)}
        variant="outline"
        className="w-full"
      >
        <MessageCircle className="h-4 w-4 mr-2" />
        Abrir Chat
      </Button>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg flex items-center gap-2">
              <MessageCircle className="h-5 w-5" />
              Chat do Contrato
            </CardTitle>
            <CardDescription>Converse diretamente sobre os detalhes</CardDescription>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowChat(false)}
          >
            Minimizar
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {/* Messages */}
        <div className="space-y-3 mb-4 max-h-96 overflow-y-auto p-4 bg-gray-50 rounded-md">
          {isLoading ? (
            <p className="text-center text-gray-500 text-sm">Carregando mensagens...</p>
          ) : messages.length === 0 ? (
            <p className="text-center text-gray-500 text-sm">
              Nenhuma mensagem ainda. Comece a conversa!
            </p>
          ) : (
            messages.map((msg: Message) => {
              const isMyMessage = msg.senderId === user?.id;
              return (
                <div
                  key={msg.id}
                  className={`flex ${isMyMessage ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[70%] rounded-lg px-4 py-2 ${
                      isMyMessage
                        ? 'bg-primary text-primary-foreground'
                        : msg.senderRole === 'VENDOR'
                        ? 'bg-blue-100 text-blue-900'
                        : 'bg-pink-100 text-pink-900'
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-semibold">
                        {isMyMessage ? 'Você' : msg.senderName}
                      </span>
                      <span className="text-xs opacity-70">
                        {formatTime(msg.createdAt)}
                      </span>
                    </div>
                    <p className="text-sm break-words">{msg.message}</p>
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <form onSubmit={handleSend} className="flex gap-2">
          <Input
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Digite sua mensagem..."
            disabled={sendMutation.isPending}
            className="flex-1"
          />
          <Button
            type="submit"
            disabled={!message.trim() || sendMutation.isPending}
            size="icon"
          >
            <Send className="h-4 w-4" />
          </Button>
        </form>

        <p className="text-xs text-gray-500 mt-2 text-center">
          As mensagens são atualizadas automaticamente
        </p>
      </CardContent>
    </Card>
  );
}

