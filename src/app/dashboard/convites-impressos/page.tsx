"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Check,
  ChevronDown,
  Heart,
  Loader2,
  MapPin,
  Package,
  Printer,
  QrCode,
  Search,
  Sparkles,
  Store,
  Truck,
} from "lucide-react";
import { api, apiErrorMessage } from "@/lib/api";
import { printOrdersApi } from "@/lib/api-client";
import { useGuests, useMyWedding } from "@/hooks/use-event-data";
import {
  Guest,
  RSVP,
  formatDate,
  guestName,
  hasContact,
  initials,
} from "@/lib/guests";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Petal } from "@/components/ui/petal";

type OrderStatus =
  | "PENDING_PAYMENT"
  | "PAID"
  | "IN_PRODUCTION"
  | "READY"
  | "DELIVERED"
  | "CANCELLED";
type Method = "GPO" | "REF";

interface PrintOrder {
  id: string;
  status: OrderStatus;
  guestIds: string[];
  quantity: number;
  unitPriceKz: number;
  creditsUsed: number;
  totalKz: number;
  deliveryMethod: "DELIVERY" | "PICKUP";
  recipientName: string;
  recipientPhone: string;
  deliveryAddress: string | null;
  notes: string | null;
  adminNote: string | null;
  paidAt: string | null;
  deliveredAt: string | null;
  createdAt: string;
}

interface Payment {
  id: string;
  status: "PENDING" | "PAID" | "FAILED" | "CANCELLED" | "EXPIRED";
  method: Method;
  amountKz: number;
  paymentUrl: string | null;
  referenceEntity: string | null;
  referenceNumber: string | null;
}

const PENDING_KEY = "tc_pending_print_payment";
/** Seleção trazida da lista de convidados. */
const PRESET_KEY = "tc_print_selection";

const formatKz = (value: number) =>
  `${String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g, " ")} Kz`;

const STATUS: Record<OrderStatus, { label: string; className: string }> = {
  PENDING_PAYMENT: {
    label: "À espera de pagamento",
    className: "bg-amber-50 text-amber-800 ring-amber-200",
  },
  PAID: {
    label: "Paga, na fila da gráfica",
    className: "bg-blush text-brand ring-blush-deep",
  },
  IN_PRODUCTION: {
    label: "Em produção",
    className: "bg-blush text-brand ring-blush-deep",
  },
  READY: {
    label: "Pronta",
    className: "bg-[#EEF3EF] text-sage ring-[#CFDDD2]",
  },
  DELIVERED: {
    label: "Entregue",
    className: "bg-[#EEF3EF] text-sage ring-[#CFDDD2]",
  },
  CANCELLED: {
    label: "Cancelada",
    className: "bg-paper text-ink-soft ring-hairline/70",
  },
};

const PROGRESS: OrderStatus[] = ["PAID", "IN_PRODUCTION", "READY", "DELIVERED"];

type Filter = "todos" | "por-imprimir" | "sem-contacto" | "confirmaram";

const FILTERS: { value: Filter; label: string }[] = [
  { value: "por-imprimir", label: "Ainda sem convite impresso" },
  { value: "sem-contacto", label: "Sem email nem telefone" },
  { value: "confirmaram", label: "Confirmaram" },
  { value: "todos", label: "Todos" },
];

export default function PrintedInvitesPage() {
  const queryClient = useQueryClient();
  const { data: wedding } = useMyWedding();
  const weddingId: string | undefined = wedding?.id;
  const { data: guests = [], isLoading: loadingGuests } = useGuests(weddingId);

  const { data: pricing } = useQuery({
    queryKey: ["print-pricing"],
    queryFn: async () => (await printOrdersApi.pricing()).data,
  });
  const unitPrice = pricing?.unitPriceKz ?? 1000;

  // Convites impressos incluídos no pacote do evento, ainda por usar
  const { data: credits } = useQuery({
    queryKey: ["print-credits", weddingId],
    queryFn: async () => (await printOrdersApi.credits(weddingId!)).data,
    enabled: !!weddingId,
  });
  const creditsAvailable = credits?.available ?? 0;

  const { data: orders = [] } = useQuery<PrintOrder[]>({
    queryKey: ["print-orders", weddingId],
    queryFn: async () => (await printOrdersApi.list(weddingId!)).data,
    enabled: !!weddingId,
  });

  // Convidados que já têm convite impresso numa encomenda ativa
  const alreadyOrdered = useMemo(() => {
    const ids = new Set<string>();
    orders
      .filter((o) => o.status !== "CANCELLED")
      .forEach((o) => o.guestIds.forEach((id) => ids.add(id)));
    return ids;
  }, [orders]);

  // ---------- Pagamento em curso ----------
  const [pendingId, setPendingId] = useState<string | null>(null);
  useEffect(() => {
    try {
      setPendingId(sessionStorage.getItem(PENDING_KEY));
    } catch {
      setPendingId(null);
    }
  }, []);

  const { data: payment } = useQuery<Payment>({
    queryKey: ["payment", pendingId],
    enabled: !!pendingId,
    queryFn: async () => (await api.get(`/payments/${pendingId}`)).data,
    refetchInterval: (query) =>
      query.state.data?.status === "PENDING" ? 4000 : false,
  });

  useEffect(() => {
    if (payment && payment.status !== "PENDING") {
      queryClient.invalidateQueries({ queryKey: ["print-orders"] });
    }
  }, [payment?.status, queryClient]); // eslint-disable-line react-hooks/exhaustive-deps

  const trackPayment = (data: Payment) => {
    try {
      sessionStorage.setItem(PENDING_KEY, data.id);
    } catch {
      // ignora
    }
    setPendingId(data.id);
    if (data.paymentUrl) {
      window.location.href = data.paymentUrl;
    }
  };

  const dismissPayment = () => {
    try {
      sessionStorage.removeItem(PENDING_KEY);
    } catch {
      // ignora
    }
    setPendingId(null);
  };

  // ---------- Nova encomenda ----------
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [filter, setFilter] = useState<Filter>("por-imprimir");
  const [search, setSearch] = useState("");
  const [deliveryMethod, setDeliveryMethod] = useState<"DELIVERY" | "PICKUP">(
    "DELIVERY",
  );
  const [recipientName, setRecipientName] = useState("");
  const [recipientPhone, setRecipientPhone] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [method, setMethod] = useState<Method>("GPO");
  const [payPhone, setPayPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Vindo da lista de convidados com uma seleção feita
  useEffect(() => {
    if (!guests.length) return;
    let preset: string[] = [];
    try {
      preset = JSON.parse(sessionStorage.getItem(PRESET_KEY) || "[]");
      sessionStorage.removeItem(PRESET_KEY);
    } catch {
      preset = [];
    }
    if (preset.length) {
      const valid = new Set(guests.map((g) => g.id));
      setSelected(new Set(preset.filter((id) => valid.has(id))));
      setFilter("todos");
    }
  }, [guests]);

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    return guests.filter((guest) => {
      if (
        term &&
        !guestName(guest).toLowerCase().includes(term) &&
        !(guest.familyGroup ?? "").toLowerCase().includes(term)
      ) {
        return false;
      }
      if (filter === "por-imprimir") return !alreadyOrdered.has(guest.id);
      if (filter === "sem-contacto") return !hasContact(guest);
      if (filter === "confirmaram") return guest.rsvpStatus === "ACCEPTED";
      return true;
    });
  }, [guests, filter, search, alreadyOrdered]);

  const allVisibleSelected =
    visible.length > 0 && visible.every((g) => selected.has(g.id));
  const toggleAllVisible = () => {
    setSelected((current) => {
      const next = new Set(current);
      if (allVisibleSelected) visible.forEach((g) => next.delete(g.id));
      else visible.forEach((g) => next.add(g.id));
      return next;
    });
  };
  const toggle = (id: string) =>
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const quantity = selected.size;
  // Os convites do pacote gastam-se primeiro; só os restantes se pagam
  const covered = Math.min(creditsAvailable, quantity);
  const total = (quantity - covered) * unitPrice;
  const needsPayment = total > 0;
  const [notice, setNotice] = useState<string | null>(null);
  const repeated = [...selected].filter((id) => alreadyOrdered.has(id)).length;

  const canSubmit =
    quantity > 0 &&
    recipientName.trim().length > 0 &&
    recipientPhone.replace(/\D/g, "").length >= 9 &&
    (deliveryMethod === "PICKUP" || deliveryAddress.trim().length > 0) &&
    (!needsPayment || payPhone.length === 9);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!weddingId || !canSubmit) return;
    setSubmitting(true);
    setError(null);
    setNotice(null);

    let orderId: string | null = null;
    try {
      const { data: order } = await printOrdersApi.create({
        weddingId,
        guestIds: [...selected],
        deliveryMethod,
        recipientName,
        recipientPhone,
        deliveryAddress:
          deliveryMethod === "DELIVERY" ? deliveryAddress : undefined,
        notes: notes || undefined,
      });
      orderId = order.id;
      queryClient.invalidateQueries({ queryKey: ["print-credits"] });
      // Coberta toda pelo pacote: já está paga e segue para a produção
      if (order.status === "PAID") {
        setSelected(new Set());
        queryClient.invalidateQueries({ queryKey: ["print-orders"] });
        setNotice(
          `Encomenda feita com ${order.quantity === 1 ? "o convite incluído" : `${order.quantity} convites incluídos`} no seu pacote. Já segue para a produção.`,
        );
        return;
      }
      const { data } = await printOrdersApi.checkout(order.id, {
        method,
        phone: payPhone,
      });
      setSelected(new Set());
      queryClient.invalidateQueries({ queryKey: ["print-orders"] });
      trackPayment(data);
    } catch (e) {
      queryClient.invalidateQueries({ queryKey: ["print-orders"] });
      queryClient.invalidateQueries({ queryKey: ["print-credits"] });
      setError(
        orderId
          ? `A encomenda ficou guardada, mas o pagamento não começou: ${apiErrorMessage(e, "tente novamente")}. Pode pagá-la na lista abaixo.`
          : apiErrorMessage(e, "Não foi possível criar a encomenda."),
      );
    } finally {
      setSubmitting(false);
    }
  };

  // ---------- Pagar ou cancelar encomendas existentes ----------
  const [payOrder, setPayOrder] = useState<PrintOrder | null>(null);
  const [cancelOrder, setCancelOrder] = useState<PrintOrder | null>(null);

  const activeOrders = orders.filter((o) => o.status !== "CANCELLED");
  const printedCount = activeOrders
    .filter((o) => o.status !== "PENDING_PAYMENT")
    .reduce((sum, o) => sum + o.quantity, 0);

  // Nomes para a pré-visualização: o casal (ou o nome do evento) e o primeiro convidado escolhido
  const hosts =
    [wedding?.coupleName1, wedding?.coupleName2]
      .filter((n: string | undefined) => n?.trim())
      .join(" & ") || "O vosso evento";
  const firstSelected = guests.find((g) => selected.has(g.id));
  const previewGuest = firstSelected
    ? guestName(firstSelected)
    : "Nome do convidado";
  // Barra do total no telemóvel: esconde-se quando o próprio resumo está à vista
  const [summaryInView, setSummaryInView] = useState(false);
  useEffect(() => {
    const element = document.getElementById("print-summary");
    if (!element || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) =>
      setSummaryInView(entry.isIntersecting),
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const step2Done =
    recipientName.trim().length > 0 &&
    recipientPhone.replace(/\D/g, "").length >= 9 &&
    (deliveryMethod === "PICKUP" || deliveryAddress.trim().length > 0);

  return (
    <div className="space-y-8 pb-8 sm:space-y-10">
      {/* Abertura: o que é, quanto custa e como fica */}
      <section className="relative overflow-hidden rounded-[2rem] border border-blush-deep/60 bg-gradient-to-br from-blush-soft via-white to-blush px-5 py-7 sm:px-10 sm:py-10">
        <Petal className="absolute -right-10 -top-12 h-48 w-48 text-blush-deep/50" />

        <div className="relative grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1 text-xs font-medium uppercase tracking-[0.18em] text-brand shadow-sm ring-1 ring-blush-deep/50">
              <Sparkles className="h-3.5 w-3.5" aria-hidden />
              Além do digital
            </p>
            <h1 className="mt-4 font-display text-3xl leading-tight text-ink sm:text-5xl">
              Convites em papel,{" "}
              <span className="italic text-brand">com carinho</span>
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-ink-soft sm:text-base">
              Para os avós, os tios e todos os que gostam de guardar o convite
              na gaveta. Cada um sai com o nome do convidado, o QR code e o
              código de entrada, e vale na porta tal como o digital.
            </p>

            <ul className="mt-6 flex flex-col gap-y-3 text-sm text-ink sm:flex-row sm:flex-wrap sm:gap-x-6">
              <HeroPoint icon={<Heart className="h-4 w-4" />}>
                Personalizado por convidado
              </HeroPoint>
              <HeroPoint icon={<QrCode className="h-4 w-4" />}>
                Válido na entrada
              </HeroPoint>
              <HeroPoint icon={<Truck className="h-4 w-4" />}>
                Entregamos ou levanta
              </HeroPoint>
            </ul>

            <p className="mt-7 flex flex-wrap items-baseline gap-x-2">
              <span className="font-display text-3xl text-ink sm:text-4xl">
                {formatKz(unitPrice)}
              </span>
              <span className="text-sm text-ink-soft">
                por convite, entrega incluída
              </span>
            </p>
            {creditsAvailable > 0 && (
              <p className="mt-3 inline-flex items-center gap-2 rounded-2xl bg-white/85 px-4 py-2 text-sm sm:rounded-full font-medium text-brand shadow-sm ring-1 ring-blush-deep/50">
                <Sparkles className="h-4 w-4" aria-hidden />O seu pacote inclui{" "}
                {creditsAvailable === 1
                  ? "1 convite"
                  : `${creditsAvailable} convites`}{" "}
                sem custo
              </p>
            )}
          </div>

          <InvitePreview
            hosts={hosts}
            guest={previewGuest}
            date={wedding?.weddingDate}
          />
        </div>
      </section>

      {pendingId && payment && (
        <PaymentBanner payment={payment} onDismiss={dismissPayment} />
      )}

      {orders.length > 0 && (
        <section aria-labelledby="orders-title" className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
            <h2 id="orders-title" className="font-display text-2xl text-ink">
              As vossas encomendas
            </h2>
            {printedCount > 0 && (
              <p className="rounded-full bg-blush px-3 py-1 text-sm text-brand">
                {printedCount}{" "}
                {printedCount === 1 ? "convite pago" : "convites pagos"}
              </p>
            )}
          </div>
          <ul className="grid gap-4 xl:grid-cols-2 [&>li]:min-w-0">
            {orders.map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                guests={guests}
                onPay={() => setPayOrder(order)}
                onCancel={() => setCancelOrder(order)}
              />
            ))}
          </ul>
        </section>
      )}

      <form
        onSubmit={submit}
        className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_23rem]"
        aria-labelledby="new-order-title"
      >
        {/* min-w-0: sem isto, os nomes longos alargam a coluna para lá do ecrã no telemóvel */}
        <div className="min-w-0 space-y-6">
          <div>
            <h2 id="new-order-title" className="font-display text-2xl text-ink">
              {orders.length ? "Nova encomenda" : "Fazer a encomenda"}
            </h2>
            <p className="mt-1 text-sm text-ink-soft">
              Dois passos simples, e o resumo vai-se compondo ao lado.
            </p>
          </div>

          <Card>
            <StepTitle
              number={1}
              done={quantity > 0}
              title="Quem recebe um convite em papel?"
            />

            <div className="mt-5 space-y-3">
              <label className="relative block">
                <span className="sr-only">Procurar convidado</span>
                <Search
                  className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft/70"
                  aria-hidden
                />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Procurar por nome ou família"
                  className="h-11 w-full rounded-full border border-hairline/80 bg-paper/60 pl-11 pr-4 text-sm placeholder:text-ink-soft/60 focus:border-brand/40 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blush"
                />
              </label>

              <div
                className="flex flex-wrap gap-2"
                role="group"
                aria-label="Filtrar convidados"
              >
                {FILTERS.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => setFilter(item.value)}
                    aria-pressed={filter === item.value}
                    className={`min-h-[40px] rounded-full px-3.5 py-2 text-sm transition-colors sm:min-h-0 sm:py-1.5 ${
                      filter === item.value
                        ? "bg-brand text-white shadow-sm shadow-brand/20"
                        : "bg-blush-soft text-ink-soft ring-1 ring-inset ring-blush-deep/50 hover:bg-blush hover:text-ink"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5 overflow-hidden rounded-2xl border border-hairline/70">
              {loadingGuests ? (
                <p className="p-6 text-sm text-ink-soft">
                  A carregar convidados...
                </p>
              ) : guests.length === 0 ? (
                <EmptyNote>
                  Ainda não há convidados.{" "}
                  <Link
                    href="/dashboard/guests"
                    className="font-medium text-brand underline underline-offset-4"
                  >
                    Adicione-os primeiro
                  </Link>
                  .
                </EmptyNote>
              ) : (
                <>
                  <div className="flex items-center justify-between gap-3 bg-paper/70 px-3 py-2 text-sm sm:px-4 sm:py-3">
                    <button
                      type="button"
                      onClick={toggleAllVisible}
                      disabled={visible.length === 0}
                      className="flex min-h-[40px] items-center gap-3 text-left font-medium text-ink disabled:opacity-50"
                    >
                      <SoftCheck checked={allVisibleSelected} />
                      {allVisibleSelected ? "Tirar" : "Escolher"}{" "}
                      {visible.length === guests.length
                        ? "todos"
                        : `estes ${visible.length}`}
                    </button>
                    {quantity > 0 && (
                      <button
                        type="button"
                        onClick={() => setSelected(new Set())}
                        className="min-h-[40px] shrink-0 px-2 text-ink-soft underline-offset-4 hover:underline"
                      >
                        Limpar
                      </button>
                    )}
                  </div>
                  {visible.length === 0 ? (
                    <EmptyNote>
                      {filter === "por-imprimir"
                        ? "Todos os convidados já têm o seu convite em papel."
                        : "Nenhum convidado neste filtro."}
                    </EmptyNote>
                  ) : (
                    <ul className="max-h-[60vh] divide-y sm:max-h-[26rem] divide-hairline/60 overflow-y-auto">
                      {visible.map((guest) => (
                        <GuestRow
                          key={guest.id}
                          guest={guest}
                          checked={selected.has(guest.id)}
                          ordered={alreadyOrdered.has(guest.id)}
                          onToggle={() => toggle(guest.id)}
                        />
                      ))}
                    </ul>
                  )}
                </>
              )}
            </div>
          </Card>

          <Card>
            <StepTitle
              number={2}
              done={step2Done}
              title="Para onde enviamos?"
            />

            <div
              className="mt-5 grid gap-3 sm:grid-cols-2"
              role="radiogroup"
              aria-label="Forma de entrega"
            >
              {[
                {
                  value: "DELIVERY" as const,
                  icon: <MapPin className="h-5 w-5" />,
                  title: "Entrega na morada",
                  text: "Levamos os convites até si.",
                },
                {
                  value: "PICKUP" as const,
                  icon: <Store className="h-5 w-5" />,
                  title: "Levantar",
                  text: "Avisamos quando estiverem prontos.",
                },
              ].map((option) => (
                <ChoiceCard
                  key={option.value}
                  name="deliveryMethod"
                  checked={deliveryMethod === option.value}
                  onChange={() => setDeliveryMethod(option.value)}
                  icon={option.icon}
                  title={option.title}
                  text={option.text}
                />
              ))}
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Field label="Quem recebe" htmlFor="recipientName">
                <input
                  id="recipientName"
                  required
                  autoComplete="name"
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder="Nome de quem recebe a encomenda"
                  className={inputClass}
                />
              </Field>
              <Field label="Telefone de contacto" htmlFor="recipientPhone">
                <input
                  id="recipientPhone"
                  required
                  inputMode="tel"
                  autoComplete="tel"
                  value={recipientPhone}
                  onChange={(e) =>
                    setRecipientPhone(e.target.value.replace(/[^\d+\s]/g, ""))
                  }
                  placeholder="923 456 789"
                  className={inputClass}
                />
              </Field>
              {deliveryMethod === "DELIVERY" && (
                <div className="sm:col-span-2">
                  <Field label="Morada de entrega" htmlFor="deliveryAddress">
                    <textarea
                      id="deliveryAddress"
                      required
                      rows={2}
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                      placeholder="Rua, número, bairro, município"
                      className={`${inputClass} h-auto py-3`}
                    />
                  </Field>
                </div>
              )}
              <div className="sm:col-span-2">
                <Field label="Notas" hint="opcional" htmlFor="notes">
                  <textarea
                    id="notes"
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Ponto de referência, melhor hora para entregar..."
                    className={`${inputClass} h-auto py-3`}
                  />
                </Field>
              </div>
            </div>
          </Card>
        </div>

        <aside className="min-w-0 lg:sticky lg:top-6 lg:self-start">
          <section
            id="print-summary"
            className="relative overflow-hidden rounded-[1.75rem] border border-blush-deep/60 bg-white shadow-[0_20px_50px_-28px_rgba(168,58,90,0.45)]"
            aria-labelledby="summary-title"
          >
            <div className="bg-gradient-to-b from-blush to-blush-soft px-5 pb-5 pt-5 sm:px-6 sm:pb-6 sm:pt-6">
              <h2 id="summary-title" className="font-display text-2xl text-ink">
                Resumo
              </h2>
              <div className="mt-4 flex items-center gap-4">
                <EnvelopeStack count={quantity} />
                <div className="min-w-0">
                  <p className="font-display text-3xl leading-none text-ink">
                    {quantity}
                  </p>
                  <p className="mt-1 text-sm text-ink-soft">
                    {quantity === 1 ? "convite em papel" : "convites em papel"}
                  </p>
                </div>
              </div>
            </div>

            {/* Picotado do talão */}
            <div className="relative h-0 border-t-2 border-dashed border-blush-deep/70">
              <span className="absolute -left-3 -top-3 h-6 w-6 rounded-full border border-blush-deep/60 bg-paper" />
              <span className="absolute -right-3 -top-3 h-6 w-6 rounded-full border border-blush-deep/60 bg-paper" />
            </div>

            <div className="px-5 pb-5 pt-5 sm:px-6 sm:pb-6">
              <dl className="space-y-2 text-sm">
                {covered > 0 && (
                  <div className="flex justify-between gap-3">
                    <dt className="text-ink-soft">{covered} do seu pacote</dt>
                    <dd className="text-sage">Incluído</dd>
                  </div>
                )}
                {(quantity - covered > 0 || covered === 0) && (
                  <div className="flex justify-between gap-3">
                    <dt className="text-ink-soft">
                      {quantity - covered} × {formatKz(unitPrice)}
                    </dt>
                    <dd className="text-ink">{formatKz(total)}</dd>
                  </div>
                )}
                <div className="flex justify-between gap-3">
                  <dt className="text-ink-soft">
                    {deliveryMethod === "DELIVERY" ? "Entrega" : "Levantamento"}
                  </dt>
                  <dd className="text-sage">Incluído</dd>
                </div>
                <div className="flex items-baseline justify-between gap-3 pt-2">
                  <dt className="font-medium text-ink">Total</dt>
                  <dd className="font-display text-3xl text-ink">
                    {formatKz(total)}
                  </dd>
                </div>
              </dl>

              {repeated > 0 && (
                <p className="mt-4 rounded-2xl bg-amber-50/80 px-4 py-2.5 text-xs leading-relaxed text-amber-900">
                  {repeated === 1
                    ? "1 convidado escolhido já tem"
                    : `${repeated} convidados escolhidos já têm`}{" "}
                  convite em papel noutra encomenda.
                </p>
              )}

              {needsPayment && (
                <>
                  <fieldset className="mt-6">
                    <legend className="text-sm font-medium text-ink">
                      Como prefere pagar?
                    </legend>
                    <MethodPicker method={method} onChange={setMethod} />
                  </fieldset>
                  <div className="mt-4">
                    <Field label="Telemóvel de quem paga" htmlFor="payPhone">
                      <input
                        id="payPhone"
                        inputMode="numeric"
                        autoComplete="tel-national"
                        maxLength={9}
                        required
                        value={payPhone}
                        onChange={(e) =>
                          setPayPhone(e.target.value.replace(/\D/g, ""))
                        }
                        placeholder="923456789"
                        className={inputClass}
                      />
                    </Field>
                  </div>
                </>
              )}

              {notice && (
                <p
                  role="status"
                  className="mt-4 rounded-2xl border border-blush-deep/60 bg-blush-soft px-4 py-3 text-sm text-ink"
                >
                  {notice}
                </p>
              )}

              {error && (
                <p
                  role="alert"
                  className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={!canSubmit || submitting}
                className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-brand px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-brand/25 transition hover:-translate-y-0.5 hover:bg-brand-dark hover:shadow-xl hover:shadow-brand/30 disabled:translate-y-0 disabled:cursor-not-allowed disabled:bg-blush-deep disabled:shadow-none"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                ) : (
                  <Heart className="h-4 w-4" aria-hidden />
                )}
                {quantity === 0
                  ? "Escolha os convidados"
                  : needsPayment
                    ? `Encomendar por ${formatKz(total)}`
                    : "Encomendar, incluído no pacote"}
              </button>
              <p className="mt-3 text-center text-xs leading-relaxed text-ink-soft">
                {needsPayment
                  ? "A produção começa logo que o pagamento é confirmado."
                  : "Sem pagamento: a produção começa assim que fizer a encomenda."}
              </p>
            </div>
          </section>
        </aside>

        {/* No telemóvel o resumo fica no fim da página: esta barra mostra o total e leva até ele */}
        {quantity > 0 && !summaryInView && (
          <div className="fixed inset-x-3 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-30 lg:hidden">
            <div className="flex items-center justify-between gap-3 rounded-full border border-blush-deep/60 bg-white/95 py-2 pl-5 pr-2 shadow-[0_12px_32px_-12px_rgba(168,58,90,0.45)] backdrop-blur">
              <p className="min-w-0 truncate text-sm text-ink">
                <span className="font-semibold">{quantity}</span>{" "}
                {quantity === 1 ? "convite" : "convites"} ·{" "}
                <span className="font-semibold">
                  {needsPayment ? formatKz(total) : "incluído"}
                </span>
              </p>
              <button
                type="button"
                onClick={() =>
                  document
                    .getElementById("summary-title")
                    ?.scrollIntoView({ behavior: "smooth", block: "start" })
                }
                className="inline-flex min-h-[40px] shrink-0 items-center rounded-full bg-brand px-4 text-sm font-semibold text-white shadow-md shadow-brand/20 hover:bg-brand-dark"
              >
                Ver resumo
              </button>
            </div>
          </div>
        )}
      </form>

      <PayOrderDialog
        order={payOrder}
        onClose={() => setPayOrder(null)}
        onStarted={trackPayment}
      />

      <ConfirmDialog
        open={!!cancelOrder}
        onOpenChange={(open) => !open && setCancelOrder(null)}
        title="Cancelar a encomenda?"
        description={
          cancelOrder
            ? `${cancelOrder.quantity} convites, ${formatKz(cancelOrder.totalKz)}. Ainda não foi paga.`
            : undefined
        }
        confirmLabel="Cancelar encomenda"
        onConfirm={async () => {
          if (!cancelOrder) return;
          await printOrdersApi.cancel(cancelOrder.id);
          setCancelOrder(null);
          queryClient.invalidateQueries({ queryKey: ["print-orders"] });
        }}
      />
    </div>
  );
}

const inputClass =
  "h-11 w-full rounded-xl border border-hairline/80 bg-paper/50 px-4 text-sm text-ink placeholder:text-ink-soft/55 transition focus:border-brand/40 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blush";

function Card({ children }: { children: React.ReactNode }) {
  return (
    <section className="rounded-[1.5rem] border border-hairline/70 bg-white p-4 shadow-[0_12px_40px_-30px_rgba(34,28,26,0.35)] sm:rounded-[1.75rem] sm:p-7">
      {children}
    </section>
  );
}

function StepTitle({
  number,
  title,
  done,
}: {
  number: number;
  title: string;
  done: boolean;
}) {
  return (
    <div className="flex items-center gap-3">
      <span
        className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-display text-lg transition-colors ${
          done ? "bg-brand text-white" : "bg-blush text-brand"
        }`}
        aria-hidden
      >
        {done ? <Check className="h-4 w-4" /> : number}
      </span>
      <h3 className="min-w-0 text-base font-semibold text-ink sm:text-lg">{title}</h3>
    </div>
  );
}

function Field({
  label,
  hint,
  htmlFor,
  children,
}: {
  label: string;
  hint?: string;
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label
        htmlFor={htmlFor}
        className="mb-1.5 block text-sm font-medium text-ink"
      >
        {label}
        {hint && (
          <span className="ml-1.5 font-normal text-ink-soft/70">{hint}</span>
        )}
      </label>
      {children}
    </div>
  );
}

function HeroPoint({
  icon,
  children,
}: {
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <li className="flex items-center gap-2">
      <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-brand shadow-sm ring-1 ring-blush-deep/50">
        {icon}
      </span>
      {children}
    </li>
  );
}

function EmptyNote({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 px-6 py-10 text-center text-sm text-ink-soft">
      <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-blush text-brand">
        <Heart className="h-5 w-5" aria-hidden />
      </span>
      <p>{children}</p>
    </div>
  );
}

/** Caixa de seleção redonda, no tom da marca. */
function SoftCheck({ checked }: { checked: boolean }) {
  return (
    <span
      className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
        checked
          ? "border-brand bg-brand text-white"
          : "border-blush-deep bg-white"
      }`}
      aria-hidden
    >
      {checked && <Check className="h-3 w-3" strokeWidth={3} />}
    </span>
  );
}

/** Como fica o convite em papel: o cartão, o selo e o QR code. */
function InvitePreview({
  hosts,
  guest,
  date,
}: {
  hosts: string;
  guest: string;
  date?: string | null;
}) {
  return (
    <div className="relative mx-auto w-full max-w-[18rem]" aria-hidden>
      {/* Envelope por trás */}
      <div className="absolute inset-x-4 -bottom-4 top-10 rotate-6 rounded-2xl bg-blush-deep/70 shadow-md" />
      <div className="relative -rotate-2 rounded-2xl border border-hairline bg-[#FFFDFB] px-6 pb-6 pt-7 text-center shadow-[0_24px_50px_-24px_rgba(140,47,74,0.45)]">
        <div className="pointer-events-none absolute inset-2.5 rounded-xl border border-blush-deep/60" />
        <p className="text-[0.6rem] uppercase tracking-[0.3em] text-ink-soft">
          Com todo o carinho
        </p>
        <p className="mt-3 font-display text-2xl italic leading-tight text-brand">
          {hosts}
        </p>
        <p className="mt-2 text-[0.7rem] text-ink-soft">
          {date
            ? formatDate(date, {
                day: "numeric",
                month: "long",
                year: "numeric",
              })
            : "convidam para o seu dia"}
        </p>
        <div className="mx-auto my-4 h-px w-16 bg-blush-deep" />
        <p className="text-[0.6rem] uppercase tracking-[0.25em] text-ink-soft">
          Para
        </p>
        <p className="mt-1 truncate font-display text-lg text-ink">{guest}</p>
        <div className="mt-4 flex items-center justify-center gap-3">
          <MiniQr />
          <span className="rounded-md bg-blush-soft px-2 py-1 font-mono text-[0.65rem] tracking-widest text-ink-soft">
            ABC-123
          </span>
        </div>
        {/* Selo de lacre */}
        <span className="absolute -right-3 -top-3 inline-flex h-12 w-12 items-center justify-center rounded-full bg-brand text-white shadow-lg ring-4 ring-blush">
          <Heart className="h-5 w-5" fill="currentColor" />
        </span>
      </div>
    </div>
  );
}

/** Padrão fixo, só para ilustrar o QR code. */
const QR_CELLS = "111011110010101110100111010010111011".split("");

function MiniQr() {
  return (
    <span className="grid h-10 w-10 grid-cols-6 gap-px rounded bg-white p-1 ring-1 ring-hairline">
      {QR_CELLS.map((cell, i) => (
        <span
          key={i}
          className={cell === "1" ? "bg-ink/80" : "bg-transparent"}
        />
      ))}
    </span>
  );
}

/** Pilha de envelopes que cresce com a quantidade escolhida. */
function EnvelopeStack({ count }: { count: number }) {
  const layers = Math.min(Math.max(count, 1), 3);
  return (
    <div className="relative h-16 w-20 shrink-0" aria-hidden>
      {Array.from({ length: layers }).map((_, i) => (
        <span
          key={i}
          className={`absolute inset-x-0 bottom-0 h-12 rounded-lg border border-blush-deep bg-white shadow-sm transition-all duration-300 ${
            count === 0 ? "opacity-50" : ""
          }`}
          style={{
            transform: `translate(${i * 5}px, ${-i * 5}px) rotate(${(i - 1) * 4}deg)`,
          }}
        >
          <svg
            viewBox="0 0 80 48"
            className="h-full w-full text-blush-deep"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            <path d="M2 4l38 24L78 4" />
          </svg>
        </span>
      ))}
      {count > 0 && (
        <span className="absolute -right-2 -top-1 inline-flex h-6 min-w-[1.5rem] items-center justify-center rounded-full bg-brand px-1.5 text-xs font-semibold text-white shadow">
          {count}
        </span>
      )}
    </div>
  );
}

function ChoiceCard({
  name,
  checked,
  onChange,
  icon,
  title,
  text,
}: {
  name: string;
  checked: boolean;
  onChange: () => void;
  icon?: React.ReactNode;
  title: string;
  text: string;
}) {
  return (
    <label
      className={`relative flex cursor-pointer items-start gap-3 rounded-2xl border p-4 text-sm transition ${
        checked
          ? "border-brand/40 bg-blush-soft shadow-[0_8px_24px_-16px_rgba(168,58,90,0.6)]"
          : "border-hairline/80 bg-white hover:border-blush-deep hover:bg-blush-soft/50"
      }`}
    >
      <input
        type="radio"
        name={name}
        checked={checked}
        onChange={onChange}
        className="sr-only"
      />
      {icon && (
        <span
          className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors ${
            checked ? "bg-brand text-white" : "bg-blush text-brand"
          }`}
        >
          {icon}
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block font-medium text-ink">{title}</span>
        <span className="mt-0.5 block text-ink-soft">{text}</span>
      </span>
      <SoftCheck checked={checked} />
    </label>
  );
}

function GuestRow({
  guest,
  checked,
  ordered,
  onToggle,
}: {
  guest: Guest;
  checked: boolean;
  ordered: boolean;
  onToggle: () => void;
}) {
  const details = [
    guest.familyGroup,
    guest.plusOne ? "com acompanhante" : null,
    !hasContact(guest) ? "sem email nem telefone" : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <li>
      <label
        className={`flex cursor-pointer items-center gap-2.5 px-3 py-3 transition-colors sm:gap-3 sm:px-4 ${
          checked ? "bg-blush-soft" : "hover:bg-paper/70"
        }`}
      >
        <input
          type="checkbox"
          checked={checked}
          onChange={onToggle}
          className="sr-only"
        />
        <SoftCheck checked={checked} />
        <span
          className={`hidden h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition-colors min-[380px]:inline-flex ${
            checked
              ? "bg-white text-brand ring-1 ring-blush-deep"
              : "bg-blush text-brand"
          }`}
          aria-hidden
        >
          {initials(guest)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-ink">
            {guestName(guest)}
          </span>
          {details && (
            <span className="block truncate text-xs text-ink-soft">
              {details}
            </span>
          )}
        </span>
        {ordered && (
          <span
            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-brand ring-1 ring-inset ring-blush-deep sm:hidden"
            title="Já encomendado"
          >
            <Printer className="h-3 w-3" aria-hidden />
            <span className="sr-only">Já encomendado</span>
          </span>
        )}
        {ordered && (
          <span className="hidden shrink-0 items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-xs text-brand ring-1 ring-inset ring-blush-deep sm:inline-flex">
            <Printer className="h-3 w-3" aria-hidden /> Já encomendado
          </span>
        )}
        <span
          className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs ring-1 ring-inset ${RSVP[guest.rsvpStatus].className}`}
        >
          {RSVP[guest.rsvpStatus].short}
        </span>
      </label>
    </li>
  );
}

function OrderCard({
  order,
  guests,
  onPay,
  onCancel,
}: {
  order: PrintOrder;
  guests: Guest[];
  onPay: () => void;
  onCancel: () => void;
}) {
  const [open, setOpen] = useState(false);
  const status = STATUS[order.status];
  const label =
    order.status === "READY"
      ? order.deliveryMethod === "PICKUP"
        ? "Pronta para levantar"
        : "Pronta, a caminho"
      : status.label;
  const step = PROGRESS.indexOf(order.status);
  const steps = [
    "Paga",
    "Em produção",
    order.deliveryMethod === "PICKUP" ? "Pronta" : "A caminho",
    "Entregue",
  ];
  const names = order.guestIds
    .map((id) => guests.find((g) => g.id === id))
    .filter((g): g is Guest => !!g)
    .map(guestName);

  return (
    <li
      className={`rounded-[1.5rem] border bg-white p-4 shadow-[0_12px_40px_-30px_rgba(34,28,26,0.35)] sm:p-6 ${
        order.status === "PENDING_PAYMENT"
          ? "border-amber-200"
          : "border-hairline/70"
      } ${order.status === "CANCELLED" ? "opacity-60" : ""}`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blush text-brand">
            <Package className="h-5 w-5" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="break-words font-semibold text-ink">
              {order.quantity} {order.quantity === 1 ? "convite" : "convites"}
              <span className="font-normal text-ink-soft">
                {" "}
                ·{" "}
                {order.totalKz > 0
                  ? formatKz(order.totalKz)
                  : "incluído no pacote"}
                {order.creditsUsed > 0 &&
                  order.totalKz > 0 &&
                  ` (${order.creditsUsed} do pacote)`}
              </span>
            </p>
            <p className="mt-0.5 break-words text-sm text-ink-soft">
              {formatDate(order.createdAt, { day: "numeric", month: "long" })} ·{" "}
              {order.deliveryMethod === "DELIVERY"
                ? order.deliveryAddress
                : "para levantar"}
            </p>
          </div>
        </div>
        <span
          className={`self-start shrink-0 rounded-full px-3 py-1 text-xs font-medium ring-1 ring-inset ${status.className}`}
        >
          {label}
        </span>
      </div>

      {step >= 0 && (
        <ol
          className="mt-5 flex items-start"
          aria-label="Progresso da encomenda"
        >
          {steps.map((text, index) => {
            const reached = index <= step;
            return (
              <li
                key={text}
                className="relative flex flex-1 flex-col items-center text-center"
              >
                {index > 0 && (
                  <span
                    className={`absolute right-1/2 top-3 h-0.5 w-full -translate-y-1/2 ${reached ? "bg-brand" : "bg-blush"}`}
                    aria-hidden
                  />
                )}
                <span
                  className={`relative z-10 inline-flex h-6 w-6 items-center justify-center rounded-full text-[0.65rem] ${
                    reached
                      ? "bg-brand text-white"
                      : "border-2 border-blush bg-white text-ink-soft"
                  } ${index === step ? "ring-4 ring-blush" : ""}`}
                >
                  {reached ? (
                    <Check className="h-3 w-3" strokeWidth={3} />
                  ) : (
                    index + 1
                  )}
                </span>
                <span
                  className={`mt-2 text-[0.7rem] leading-tight sm:text-xs ${reached ? "font-medium text-ink" : "text-ink-soft"}`}
                >
                  {text}
                </span>
              </li>
            );
          })}
        </ol>
      )}

      {order.adminNote && (
        <p className="mt-5 flex gap-2 rounded-2xl bg-blush-soft px-4 py-3 text-sm text-ink">
          <Heart className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden />
          <span className="min-w-0 break-words">{order.adminNote}</span>
        </p>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-2 text-sm">
        {order.status === "PENDING_PAYMENT" && (
          <>
            <button
              type="button"
              onClick={onPay}
              className="min-h-[40px] rounded-full bg-brand px-5 py-2 font-semibold text-white shadow-md shadow-brand/20 hover:bg-brand-dark"
            >
              Pagar {formatKz(order.totalKz)}
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="min-h-[40px] rounded-full px-4 py-2 text-ink-soft hover:bg-paper hover:text-ink"
            >
              Cancelar
            </button>
          </>
        )}
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="ml-auto inline-flex min-h-[40px] items-center gap-1 rounded-full px-3 py-2 text-ink-soft hover:bg-blush-soft hover:text-brand"
        >
          {open ? "Esconder convidados" : "Ver convidados"}
          <ChevronDown
            className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`}
            aria-hidden
          />
        </button>
      </div>
      {open && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {names.map((name, i) => (
            <span
              key={`${name}-${i}`}
              className="rounded-full bg-paper px-3 py-1 text-xs text-ink ring-1 ring-inset ring-hairline/70"
            >
              {name}
            </span>
          ))}
          {names.length < order.quantity && (
            <span className="px-1 py-1 text-xs text-ink-soft">
              e {order.quantity - names.length} que entretanto saíram da lista
            </span>
          )}
        </div>
      )}
    </li>
  );
}

function MethodPicker({
  method,
  onChange,
}: {
  method: Method;
  onChange: (m: Method) => void;
}) {
  return (
    <div className="mt-2 grid gap-2">
      {[
        {
          value: "GPO" as const,
          title: "Multicaixa Express",
          text: "Confirma no telemóvel com o PIN.",
        },
        {
          value: "REF" as const,
          title: "Referência Multicaixa",
          text: "Paga na app do banco ou no ATM.",
        },
      ].map((option) => (
        <ChoiceCard
          key={option.value}
          name="payMethod"
          checked={method === option.value}
          onChange={() => onChange(option.value)}
          title={option.title}
          text={option.text}
        />
      ))}
    </div>
  );
}

function PayOrderDialog({
  order,
  onClose,
  onStarted,
}: {
  order: PrintOrder | null;
  onClose: () => void;
  onStarted: (payment: Payment) => void;
}) {
  const [method, setMethod] = useState<Method>("GPO");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pay = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!order) return;
    setBusy(true);
    setError(null);
    try {
      const { data } = await printOrdersApi.checkout(order.id, {
        method,
        phone,
      });
      onClose();
      onStarted(data);
    } catch (e) {
      setError(apiErrorMessage(e, "Não foi possível iniciar o pagamento."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={!!order} onOpenChange={(open) => !open && onClose()}>
      {order && (
        <DialogContent
          title={`Pagar ${formatKz(order.totalKz)}`}
          description={`${order.quantity} ${order.quantity === 1 ? "convite em papel" : "convites em papel"}`}
        >
          <form onSubmit={pay} className="space-y-4">
            <MethodPicker method={method} onChange={setMethod} />
            <Field label="Telemóvel de quem paga" htmlFor="dialogPhone">
              <input
                id="dialogPhone"
                inputMode="numeric"
                maxLength={9}
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                placeholder="923456789"
                className={inputClass}
              />
            </Field>
            {error && (
              <p
                role="alert"
                className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
              >
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={busy || phone.length !== 9}
              className="inline-flex w-full items-center justify-center rounded-full bg-brand px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-brand/25 hover:bg-brand-dark disabled:bg-blush-deep disabled:shadow-none"
            >
              {busy && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
              )}
              Continuar para o pagamento
            </button>
          </form>
        </DialogContent>
      )}
    </Dialog>
  );
}

function PaymentBanner({
  payment,
  onDismiss,
}: {
  payment: Payment;
  onDismiss: () => void;
}) {
  const base =
    "flex items-start gap-3 rounded-[1.5rem] border px-4 py-4 text-sm sm:gap-4 sm:px-5";

  if (payment.status === "PENDING") {
    return (
      <div
        className={`${base} border-amber-200 bg-amber-50/80 text-amber-900`}
        role="status"
      >
        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
        </span>
        <div className="min-w-0 break-words">
          <p className="font-medium">
            A aguardar a confirmação do pagamento de{" "}
            {formatKz(payment.amountKz)}
          </p>
          {payment.method === "GPO" ? (
            <p className="mt-0.5">
              Confirme o pedido na app Multicaixa Express.
            </p>
          ) : payment.referenceNumber ? (
            <p className="mt-0.5">
              Entidade <strong>{payment.referenceEntity}</strong>, referência{" "}
              <strong>{payment.referenceNumber}</strong>. A produção começa
              assim que o pagamento for confirmado.
            </p>
          ) : null}
        </div>
      </div>
    );
  }

  if (payment.status === "PAID") {
    return (
      <div
        className={`${base} border-blush-deep/60 bg-gradient-to-r from-blush to-blush-soft text-ink`}
        role="status"
      >
        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand text-white">
          <Heart className="h-4 w-4" fill="currentColor" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-medium">Pagamento confirmado.</p>
          <p className="mt-0.5 text-ink-soft">
            Os vossos convites já seguiram para a gráfica. Acompanhe o estado
            aqui.
          </p>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          className="min-h-[40px] shrink-0 rounded-full px-3 py-1 text-ink-soft hover:bg-white/70 hover:text-ink sm:min-h-0"
        >
          Fechar
        </button>
      </div>
    );
  }

  const text =
    payment.status === "EXPIRED"
      ? "O prazo do pagamento terminou sem confirmação."
      : payment.status === "CANCELLED"
        ? "O pagamento foi cancelado."
        : "O pagamento não foi aceite.";

  return (
    <div
      className={`${base} border-red-200 bg-red-50/80 text-red-900`}
      role="alert"
    >
      <p className="min-w-0 flex-1">
        <span className="font-medium">{text}</span> A encomenda continua
        guardada e pode pagá-la na lista abaixo.
      </p>
      <button
        type="button"
        onClick={onDismiss}
        className="min-h-[40px] shrink-0 rounded-full px-3 py-1 hover:bg-white/70 sm:min-h-0"
      >
        Fechar
      </button>
    </div>
  );
}
