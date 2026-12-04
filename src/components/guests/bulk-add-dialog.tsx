'use client';

import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { guestsApi } from '@/lib/api-client';
import { apiErrorMessage } from '@/lib/api';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { splitName } from '@/lib/guests';

interface ParsedRow {
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
}

/**
 * Uma linha por convidado. Depois do nome pode vir telefone e/ou email,
 * separados por vírgula, ponto e vírgula ou tabulação (colar de uma folha de cálculo funciona).
 */
export function parseGuestLines(text: string): ParsedRow[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const parts = line.split(/[,;\t]/).map((part) => part.trim()).filter(Boolean);
      let name = '';
      let email: string | undefined;
      let phone: string | undefined;
      for (const part of parts) {
        if (!email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(part)) email = part;
        else if (!phone && /^\+?[\d\s().-]{9,}$/.test(part)) phone = part;
        else if (!name) name = part;
      }
      return { ...splitName(name), email, phone };
    })
    .filter((row) => row.firstName);
}

export function BulkAddDialog({
  open,
  onOpenChange,
  weddingId,
  groups,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  weddingId: string;
  groups: string[];
  onSaved: () => void;
}) {
  const [text, setText] = useState('');
  const [group, setGroup] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const rows = useMemo(() => parseGuestLines(text), [text]);
  const withContact = rows.filter((row) => row.email || row.phone).length;

  const save = async () => {
    if (rows.length === 0) return;
    setSaving(true);
    setError(null);
    try {
      const { data } = await guestsApi.importCSV(
        weddingId,
        rows.map((row) => ({ ...row, familyGroup: group.trim() || undefined })),
      );
      toast.success(`${data.count} ${data.count === 1 ? 'convidado adicionado' : 'convidados adicionados'}.`);
      onSaved();
      setText('');
      setGroup('');
      onOpenChange(false);
    } catch (e) {
      setError(apiErrorMessage(e, 'Não foi possível adicionar os convidados.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="sm:max-w-xl"
        title="Adicionar vários convidados"
        description="Escreva ou cole um convidado por linha. Pode juntar o telemóvel ou o email depois de uma vírgula."
      >
        <label htmlFor="bulk-guests" className="sr-only">
          Lista de convidados
        </label>
        <textarea
          id="bulk-guests"
          rows={9}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={'Maria Fernandes, 923 456 789\nJoão Kiala, joao@exemplo.com\nAvó Teresa'}
          className="w-full rounded-xl border border-hairline/80 bg-white px-3 py-2 font-mono text-base sm:text-sm focus:outline-none focus:ring-4 focus:ring-blush focus:border-brand/40"
        />

        <div className="mt-4">
          <label htmlFor="bulk-group" className="text-sm font-medium">
            Grupo ou família de todos <span className="font-normal text-ink-soft">(opcional)</span>
          </label>
          <input
            id="bulk-group"
            list="bulk-groups"
            value={group}
            onChange={(e) => setGroup(e.target.value)}
            placeholder="Ex.: Colegas do noivo"
            className="mt-1 h-11 w-full rounded-xl border border-hairline/80 bg-white px-3 text-base sm:h-10 sm:text-sm focus:outline-none focus:ring-4 focus:ring-blush focus:border-brand/40"
          />
          <datalist id="bulk-groups">
            {groups.map((g) => (
              <option key={g} value={g} />
            ))}
          </datalist>
        </div>

        <p className="mt-4 text-sm text-ink-soft" aria-live="polite">
          {rows.length === 0
            ? 'Ainda sem convidados.'
            : `${rows.length} ${rows.length === 1 ? 'convidado' : 'convidados'}, ${withContact} com contacto.`}
        </p>

        {error && (
          <p role="alert" className="mt-3 rounded-md border border-blush-deep/60 bg-blush-soft px-3 py-2 text-sm text-rose-800">
            {error}
          </p>
        )}

        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={save} disabled={saving || rows.length === 0}>
            {saving ? 'A adicionar...' : rows.length > 0 ? `Adicionar ${rows.length}` : 'Adicionar'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
