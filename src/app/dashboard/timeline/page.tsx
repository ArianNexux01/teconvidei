export default function TimelinePage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl leading-tight text-ink sm:text-4xl">Cronograma</h1>
        <p className="mt-1 text-ink-soft">Tarefas e prazos do seu evento</p>
      </div>

      <div className="rounded-[1.5rem] border border-hairline/70 bg-white p-5 shadow-[0_12px_40px_-30px_rgba(34,28,26,0.35)] sm:p-8">
        <p className="font-medium text-ink">Esta funcionalidade ainda não está disponível</p>
        <p className="mt-2 max-w-xl text-sm text-ink-soft">
          Estamos a preparar uma lista de tarefas com prazos, baseada na data do seu evento. Entretanto, pode acompanhar os
          convites, as confirmações de presença e o orçamento nas outras secções.
        </p>
      </div>
    </div>
  );
}
