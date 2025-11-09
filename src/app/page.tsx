'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Heart,
  CheckCircle,
  Users,
  Gift,
  Calendar,
  Map,
  Mail,
  Table2,
  DollarSign,
  Camera,
  Clock,
  Star,
  Sparkles,
  ArrowRight,
  Shield,
  Zap,
  Phone,
  Quote,
  TrendingUp,
  MessageCircle
} from 'lucide-react';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-white">
      {/* Navbar */}
      <nav className="border-b bg-white/95 backdrop-blur-sm sticky top-0 z-50 shadow-sm">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center hover:opacity-80 transition-opacity">
            <Image
              src="/images/logo.svg"
              alt="Te Convidei"
              width={160}
              height={48}
              priority
            />
          </Link>
          <div className="flex items-center gap-3">
            <Button asChild variant="ghost" size="sm">
              <Link href="/scan-invite">
                <Camera className="mr-2 h-4 w-4" />
                Validar Convite
              </Link>
            </Button>
            <Button asChild variant="ghost" size="sm">
              <Link href="/auth/login">Entrar</Link>
            </Button>
            <Button asChild size="sm" className="bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600">
              <Link href="/auth/register">
                <Heart className="mr-2 h-4 w-4" />
                Começar Grátis
              </Link>
            </Button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative bg-gradient-to-b from-pink-50 via-white to-white py-20 md:py-32 overflow-hidden">
        {/* Decorative circles */}
        <div className="absolute top-20 left-10 w-72 h-72 bg-pink-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob"></div>
        <div className="absolute top-40 right-10 w-72 h-72 bg-rose-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-2000"></div>
        <div className="absolute -bottom-20 left-1/2 w-72 h-72 bg-purple-200 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-4000"></div>

        <div className="container mx-auto px-4 text-center relative z-10">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-white rounded-full border border-pink-200 mb-6 shadow-sm hover:shadow-md transition-shadow">
            <Sparkles className="h-4 w-4 text-pink-500" />
            <span className="text-sm font-medium text-gray-700">Mais de 1000 casais já confiam em nós</span>
          </div>

          <h1 className="font-serif text-5xl md:text-7xl font-bold text-gray-900 mb-6 leading-tight">
            Organize o casamento dos <br />
            <span className="bg-gradient-to-r from-pink-600 via-rose-500 to-pink-600 bg-clip-text text-transparent animate-gradient">
              seus sonhos
            </span>
          </h1>

          <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto leading-relaxed">
            Plataforma completa com IA para ajudar você a planejar cada detalhe.
            <br />Simples, elegante e eficiente. 💕
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-16">
            <Button asChild size="lg" className="text-lg bg-gradient-to-r from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 shadow-lg hover:shadow-xl transition-all hover:scale-105">
              <Link href="/auth/register">
                <Heart className="mr-2 h-5 w-5" />
                Começar Grátis Agora
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="text-lg border-2 hover:bg-pink-50 hover:border-pink-300 transition-all">
              <Link href="/auth/login">
                Já tenho conta
              </Link>
            </Button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 max-w-4xl mx-auto">
            {[
              { value: '1.2K+', label: 'Casamentos', icon: Heart },
              { value: '50K+', label: 'Convidados', icon: Users },
              { value: '5K+', label: 'Fornecedores', icon: Star },
              { value: '98%', label: 'Satisfação', icon: TrendingUp },
            ].map((stat, idx) => (
              <div key={idx} className="bg-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all hover:-translate-y-1 border border-gray-100">
                <stat.icon className="h-6 w-6 text-pink-500 mx-auto mb-2" />
                <div className="text-3xl font-bold bg-gradient-to-r from-pink-600 to-rose-600 bg-clip-text text-transparent">{stat.value}</div>
                <div className="text-sm text-gray-600 font-medium">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section - MELHORADO */}
      <section className="py-24 bg-gradient-to-b from-white via-gray-50 to-white">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <Badge className="mb-4 bg-pink-100 text-pink-700 hover:bg-pink-200 px-4 py-2">
              Funcionalidades Completas
            </Badge>
            <h2 className="text-4xl md:text-5xl font-serif font-bold text-gray-900 mb-4">
              Tudo que você precisa em um só lugar
            </h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto leading-relaxed">
              Ferramentas profissionais e intuitivas para transformar o planejamento do seu casamento
              em uma experiência memorável e sem estresse
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-7xl mx-auto">
            {[
              {
                icon: Users,
                title: 'Gestão de Convidados',
                description: 'Liste, organize e acompanhe confirmações. Envie convites digitais lindos e personalizados.',
                gradient: 'from-blue-500 to-cyan-500',
                lightBg: 'bg-blue-50',
                darkColor: 'text-blue-700'
              },
              {
                icon: Table2,
                title: 'Mesas e Disposição',
                description: 'Organize visualmente onde cada convidado vai sentar. Drag & drop intuitivo e sugestões automáticas.',
                gradient: 'from-purple-500 to-pink-500',
                lightBg: 'bg-purple-50',
                darkColor: 'text-purple-700'
              },
              {
                icon: DollarSign,
                title: 'Controle Financeiro',
                description: 'Orçamento detalhado, gráficos em tempo real e alertas inteligentes para não estourar o budget.',
                gradient: 'from-emerald-500 to-teal-500',
                lightBg: 'bg-emerald-50',
                darkColor: 'text-emerald-700'
              },
              {
                icon: Calendar,
                title: 'Timeline e Tarefas',
                description: 'Cronograma completo com checklist automático baseado na data do casamento. Nunca perca um prazo!',
                gradient: 'from-orange-500 to-red-500',
                lightBg: 'bg-orange-50',
                darkColor: 'text-orange-700'
              },
              {
                icon: Gift,
                title: 'Lista de Presentes',
                description: 'Crie sua lista ou fundo financeiro. Pagamentos online seguros e notificações em tempo real.',
                gradient: 'from-pink-500 to-rose-500',
                lightBg: 'bg-pink-50',
                darkColor: 'text-pink-700'
              },
              {
                icon: Camera,
                title: 'Galeria Colaborativa',
                description: 'Convidados enviam fotos ao vivo. Crie um álbum coletivo das memórias mais especiais.',
                gradient: 'from-indigo-500 to-purple-500',
                lightBg: 'bg-indigo-50',
                darkColor: 'text-indigo-700'
              },
              {
                icon: Map,
                title: 'Site do Casamento',
                description: 'Página personalizada com todas as infos. 3 templates lindos, domínio próprio e 100% responsivo.',
                gradient: 'from-teal-500 to-cyan-500',
                lightBg: 'bg-teal-50',
                darkColor: 'text-teal-700'
              },
              {
                icon: Star,
                title: 'Marketplace',
                description: 'Encontre os melhores fornecedores da região. Avaliações reais, portfólio e chat direto.',
                gradient: 'from-yellow-500 to-amber-500',
                lightBg: 'bg-yellow-50',
                darkColor: 'text-yellow-700'
              },
              {
                icon: Heart,
                title: 'Padrinhos VIP',
                description: 'Área exclusiva para coordenar com madrinhas e padrinhos. Chat de grupo e tarefas colaborativas.',
                gradient: 'from-red-500 to-pink-500',
                lightBg: 'bg-red-50',
                darkColor: 'text-red-700'
              },
            ].map((feature, idx) => (
              <Card
                key={idx}
                className={`group border-0 shadow-md hover:shadow-2xl transition-all duration-300 hover:-translate-y-2 ${feature.lightBg} overflow-hidden relative`}
              >
                {/* Gradient decoration */}
                <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${feature.gradient}`}></div>

                <CardHeader className="pb-4">
                  <div className={`inline-flex p-4 rounded-2xl bg-gradient-to-br ${feature.gradient} mb-4 group-hover:scale-110 group-hover:rotate-3 transition-all duration-300 shadow-lg`}>
                    <feature.icon className="h-7 w-7 text-white" />
                  </div>
                  <CardTitle className={`text-xl font-bold ${feature.darkColor} group-hover:text-gray-900 transition-colors`}>
                    {feature.title}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-base text-gray-700 leading-relaxed">
                    {feature.description}
                  </CardDescription>
                </CardContent>

                {/* Hover effect decoration */}
                <div className={`absolute bottom-0 right-0 w-32 h-32 bg-gradient-to-br ${feature.gradient} opacity-0 group-hover:opacity-10 transition-opacity duration-300 rounded-full blur-2xl -mb-16 -mr-16`}></div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials - NOVO */}
      <section className="py-20 bg-gradient-to-r from-pink-500 via-rose-500 to-pink-500">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-4xl md:text-5xl font-serif font-bold text-white mb-4">
              O que os casais dizem
            </h2>
            <p className="text-white/90 text-lg max-w-2xl mx-auto">
              Histórias reais de quem já organizou o casamento dos sonhos com a gente
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
            {[
              {
                name: 'Maria & João',
                date: 'Casados em Jun/2024',
                text: 'Simplesmente PERFEITO! Conseguimos organizar tudo em 3 meses. A plataforma é super intuitiva e nos salvou muito tempo.',
                rating: 5
              },
              {
                name: 'Ana & Carlos',
                date: 'Casados em Ago/2024',
                text: 'O controle de orçamento foi essencial. Não gastamos mais do que planejamos e ainda conseguimos economizar!',
                rating: 5
              },
              {
                name: 'Julia & Pedro',
                date: 'Casados em Set/2024',
                text: 'A galeria colaborativa foi incrível! Recebemos mais de 500 fotos dos convidados no mesmo dia. Amamos! 💕',
                rating: 5
              },
            ].map((testimonial, idx) => (
              <Card key={idx} className="bg-white border-0 shadow-xl hover:shadow-2xl transition-all hover:-translate-y-1">
                <CardContent className="pt-6">
                  <Quote className="h-8 w-8 text-pink-300 mb-4" />
                  <p className="text-gray-700 mb-4 leading-relaxed italic">
                    "{testimonial.text}"
                  </p>
                  <div className="flex items-center gap-1 mb-3">
                    {[...Array(testimonial.rating)].map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                    ))}
                  </div>
                  <div className="font-bold text-gray-900">{testimonial.name}</div>
                  <div className="text-sm text-gray-500">{testimonial.date}</div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-24 bg-white">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <Badge className="mb-4 bg-purple-100 text-purple-700 hover:bg-purple-200 px-4 py-2">
              Processo Simples
            </Badge>
            <h2 className="text-4xl md:text-5xl font-serif font-bold text-gray-900 mb-4">
              Como funciona?
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Três passos simples para começar a organizar o casamento perfeito
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8 max-w-6xl mx-auto">
            {[
              {
                step: '01',
                title: 'Crie sua conta grátis',
                description: 'Cadastro rápido em menos de 2 minutos. Sem cartão de crédito. Sem pegadinhas.',
                icon: Zap,
                color: 'from-yellow-400 to-orange-500'
              },
              {
                step: '02',
                title: 'Configure seu evento',
                description: 'Adicione data, local e informações básicas. Nosso assistente te guia em cada passo.',
                icon: Heart,
                color: 'from-pink-400 to-rose-500'
              },
              {
                step: '03',
                title: 'Organize com facilidade',
                description: 'Use todas as ferramentas para gerenciar convidados, orçamento, fornecedores e muito mais.',
                icon: CheckCircle,
                color: 'from-green-400 to-emerald-500'
              },
            ].map((step, idx) => (
              <div key={idx} className="relative group">
                <div className="bg-gradient-to-br from-gray-50 to-white rounded-3xl p-8 shadow-lg hover:shadow-2xl transition-all border-2 border-gray-100 hover:border-pink-200 h-full">
                  <div className={`absolute -top-6 left-8 bg-gradient-to-r ${step.color} text-white w-16 h-16 rounded-2xl flex items-center justify-center text-2xl font-bold shadow-xl group-hover:scale-110 transition-transform`}>
                    {step.step}
                  </div>
                  <div className={`inline-flex p-3 rounded-xl bg-gradient-to-br ${step.color} mb-6 mt-6`}>
                    <step.icon className="h-6 w-6 text-white" />
                  </div>
                  <h3 className="text-2xl font-bold text-gray-900 mb-3">{step.title}</h3>
                  <p className="text-gray-600 leading-relaxed">{step.description}</p>
                </div>
                {idx < 2 && (
                  <div className="hidden lg:block absolute top-1/2 -right-4 transform translate-x-1/2 -translate-y-1/2 z-10">
                    <div className="bg-pink-100 rounded-full p-2">
                      <ArrowRight className="h-6 w-6 text-pink-500" />
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="py-24 bg-gradient-to-b from-gray-50 to-white">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-2 gap-16 items-center max-w-6xl mx-auto">
            <div>
              <Badge className="mb-4 bg-green-100 text-green-700 hover:bg-green-200 px-4 py-2">
                Por que escolher?
              </Badge>
              <h2 className="text-4xl md:text-5xl font-serif font-bold text-gray-900 mb-6">
                Tecnologia + Amor = Casamento Perfeito
              </h2>
              <p className="text-lg text-gray-600 mb-8">
                Desenvolvemos a plataforma pensando em cada detalhe da sua jornada.
                Do noivado à lua de mel, estamos com você! 💍
              </p>
              <div className="space-y-6">
                {[
                  {
                    icon: Shield,
                    title: 'Segurança Total',
                    description: 'Criptografia de ponta e proteção LGPD. Seus dados estão seguros conosco.',
                    color: 'text-green-600',
                    bg: 'bg-green-100'
                  },
                  {
                    icon: Zap,
                    title: 'Super Rápido',
                    description: 'Interface moderna e responsiva. Tudo acontece em tempo real, sem demoras.',
                    color: 'text-yellow-600',
                    bg: 'bg-yellow-100'
                  },
                  {
                    icon: MessageCircle,
                    title: 'Suporte Dedicado',
                    description: 'Time de especialistas pronto para ajudar via chat, email ou telefone.',
                    color: 'text-blue-600',
                    bg: 'bg-blue-100'
                  },
                  {
                    icon: Heart,
                    title: 'Feito com Amor',
                    description: 'Cada pixel foi pensado para tornar seu planejamento mais leve e feliz.',
                    color: 'text-pink-600',
                    bg: 'bg-pink-100'
                  },
                ].map((benefit, idx) => (
                  <div key={idx} className="flex gap-4 items-start group">
                    <div className={`p-3 ${benefit.bg} rounded-xl group-hover:scale-110 transition-transform shadow-sm`}>
                      <benefit.icon className={`h-6 w-6 ${benefit.color}`} />
                    </div>
                    <div>
                      <h3 className="font-bold text-lg text-gray-900 mb-1">{benefit.title}</h3>
                      <p className="text-gray-600 leading-relaxed">{benefit.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-tr from-pink-200 to-rose-200 rounded-3xl transform rotate-3 opacity-50"></div>
              <div className="relative bg-white rounded-3xl shadow-2xl p-8 border-4 border-pink-100 backdrop-blur">
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-5 bg-gradient-to-r from-pink-50 to-rose-50 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex items-center gap-3">
                      <Users className="h-8 w-8 text-pink-500" />
                      <span className="font-semibold text-gray-700">Total de Convidados</span>
                    </div>
                    <span className="text-3xl font-bold text-pink-600">156</span>
                  </div>
                  <div className="flex items-center justify-between p-5 bg-gradient-to-r from-green-50 to-emerald-50 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex items-center gap-3">
                      <CheckCircle className="h-8 w-8 text-green-500" />
                      <span className="font-semibold text-gray-700">Confirmados</span>
                    </div>
                    <span className="text-3xl font-bold text-green-600">142</span>
                  </div>
                  <div className="flex items-center justify-between p-5 bg-gradient-to-r from-blue-50 to-cyan-50 rounded-2xl shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex items-center gap-3">
                      <DollarSign className="h-8 w-8 text-blue-500" />
                      <span className="font-semibold text-gray-700">Orçamento Usado</span>
                    </div>
                    <span className="text-3xl font-bold text-blue-600">78%</span>
                  </div>
                  <div className="p-5 bg-gradient-to-r from-purple-50 to-pink-50 rounded-2xl text-center shadow-sm hover:shadow-md transition-shadow">
                    <Clock className="h-10 w-10 text-purple-600 mx-auto mb-2" />
                    <p className="text-2xl font-bold text-gray-900">45 dias</p>
                    <p className="text-sm text-gray-600">para o grande dia!</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 bg-gradient-to-r from-pink-500 via-rose-500 to-red-500 text-white relative overflow-hidden">
        {/* Decorative elements */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-10 left-10 w-64 h-64 border-4 border-white rounded-full"></div>
          <div className="absolute bottom-10 right-10 w-96 h-96 border-4 border-white rounded-full"></div>
        </div>

        <div className="container mx-auto px-4 text-center relative z-10">
          <h2 className="text-4xl md:text-6xl font-serif font-bold mb-6">
            Pronto para começar sua jornada?
          </h2>
          <p className="text-xl md:text-2xl mb-10 max-w-3xl mx-auto opacity-95 leading-relaxed">
            Junte-se a milhares de casais que já estão vivendo a melhor fase das suas vidas
            com organização e tranquilidade
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button asChild size="lg" variant="secondary" className="text-lg shadow-2xl hover:shadow-3xl transition-all hover:scale-105 px-8 py-6">
              <Link href="/auth/register">
                <Heart className="mr-2 h-5 w-5" />
                Criar Conta Grátis
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="text-lg border-2 border-white text-white hover:bg-white/20 backdrop-blur-sm px-8 py-6">
              <Link href="/auth/register-vendor">
                <Star className="mr-2 h-5 w-5" />
                Sou Fornecedor
              </Link>
            </Button>
          </div>
          <p className="mt-8 text-white/80 text-sm">
            💳 Sem cartão de crédito • ✨ Começe grátis • 🔒 100% Seguro
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-300 py-16">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-4 gap-12 mb-12">
            <div>
              <Image
                src="/images/logo.svg"
                alt="Te Convidei"
                width={140}
                height={42}
                className="mb-4 brightness-0 invert"
              />
              <p className="text-sm text-gray-400 leading-relaxed mb-4">
                A plataforma mais completa para organizar o casamento dos seus sonhos.
              </p>
              <div className="flex gap-3">
                {/* Social icons could go here */}
              </div>
            </div>

            <div>
              <h3 className="font-bold text-white mb-4 text-lg">Para Casais</h3>
              <ul className="space-y-3 text-sm">
                <li><Link href="/auth/register" className="hover:text-pink-400 transition-colors flex items-center gap-2">
                  <ArrowRight className="h-3 w-3" /> Criar Conta
                </Link></li>
                <li><Link href="/auth/login" className="hover:text-pink-400 transition-colors flex items-center gap-2">
                  <ArrowRight className="h-3 w-3" /> Fazer Login
                </Link></li>
                <li><Link href="#" className="hover:text-pink-400 transition-colors flex items-center gap-2">
                  <ArrowRight className="h-3 w-3" /> Funcionalidades
                </Link></li>
              </ul>
            </div>

            <div>
              <h3 className="font-bold text-white mb-4 text-lg">Para Fornecedores</h3>
              <ul className="space-y-3 text-sm">
                <li><Link href="/auth/register-vendor" className="hover:text-pink-400 transition-colors flex items-center gap-2">
                  <ArrowRight className="h-3 w-3" /> Cadastrar Empresa
                </Link></li>
                <li><Link href="#" className="hover:text-pink-400 transition-colors flex items-center gap-2">
                  <ArrowRight className="h-3 w-3" /> Planos
                </Link></li>
                <li><Link href="#" className="hover:text-pink-400 transition-colors flex items-center gap-2">
                  <ArrowRight className="h-3 w-3" /> Suporte
                </Link></li>
              </ul>
            </div>

            <div>
              <h3 className="font-bold text-white mb-4 text-lg">Contato</h3>
              <ul className="space-y-3 text-sm">
                <li className="flex items-center gap-2 hover:text-pink-400 transition-colors">
                  <Mail className="h-4 w-4" />
                  contato@casamento.app
                </li>
                <li className="flex items-center gap-2 hover:text-pink-400 transition-colors">
                  <Phone className="h-4 w-4" />
                  (11) 99999-9999
                </li>
              </ul>
            </div>
          </div>

          <div className="border-t border-gray-800 pt-8 text-center">
            <p className="text-sm text-gray-400">
              &copy; {new Date().getFullYear()} Te Convidei. Todos os direitos reservados.
            </p>
            <p className="text-xs text-gray-500 mt-2">
              Feito com 💕 para casais apaixonados
            </p>
          </div>
        </div>
      </footer>

      <style jsx>{`
        @keyframes blob {
          0%, 100% { transform: translate(0, 0) scale(1); }
          33% { transform: translate(30px, -50px) scale(1.1); }
          66% { transform: translate(-20px, 20px) scale(0.9); }
        }
        .animate-blob {
          animation: blob 7s infinite;
        }
        .animation-delay-2000 {
          animation-delay: 2s;
        }
        .animation-delay-4000 {
          animation-delay: 4s;
        }
        @keyframes gradient {
          0%, 100% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
        }
        .animate-gradient {
          background-size: 200% 200%;
          animation: gradient 3s ease infinite;
        }
      `}</style>
    </div>
  );
}
