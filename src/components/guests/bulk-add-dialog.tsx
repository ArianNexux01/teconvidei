'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { AlertTriangle, Contact, Download, FileSpreadsheet, PenLine, Upload, X } from 'lucide-react';
import { guestsApi } from '@/lib/api-client';
import { apiErrorMessage } from '@/lib/api';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import {
  IMPORT_MAX_ROWS,
  ImportRow,
  buildRow,
  contactPickerSupported,
  dedupeRows,
  downloadGuestTemplate,
  isImportable,
  parseVCard,
  pickPhoneContacts,
  readGuestSpreadsheet,
} from '@/lib/guest-import';

type Mode = 'text' | 'excel' | 'contacts';

/**
 * Uma linha por convidado. Depois do nome pode vir telefone e/ou email,
 * separados por vírgula, ponto e vírgula ou tabulação (colar de uma folha de cálculo funciona).
 */
export function parseGuestLines(text: string): ImportRow[] {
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
        if (!email && part.includes('@')) email = part;
        else if (!phone && /^\+?[\d\s().-]{6,}$/.test(part)) phone = part;
        else if (!name) name = part;
      }
      return buildRow({ fullName: name, email, phone });
    })
    .filter((row): row is ImportRow => row !== null);
}

const TABS: { value: Mode; label: string; icon: React.ReactNode }[] = [
  { value: 'text', label: 'Escrever', icon: <PenLine className="h-4 w-4" /> },
  { value: 'excel', label: 'Excel', icon: <FileSpreadsheet className="h-4 w-4" /> },
  { value: 'contacts', label: 'Contactos', icon: <Contact className="h-4 w-4" /> },
];

const fieldClass =
  'mt-1 h-11 w-full rounded-xl border border-hairline/80 bg-white px-3 text-base sm:h-10 sm:text-sm focus:outline-none focus:ring-4 focus:ring-blush focus:border-brand/40';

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
  const [mode, setMode] = useState<Mode>('text');
  const [text, setText] = useState('');
  /** Linhas vindas de um ficheiro ou dos contactos (no modo "Escrever" vêm do texto). */
  const [imported, setImported] = useState<ImportRow[]>([]);
  const [source, setSource] = useState<string | null>(null);
  const [group, setGroup] = useState('');
  const [saving, setSaving] = useState(false);
  const [reading, setReading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pickerSupported, setPickerSupported] = useState(false);
  const excelInput = useRef<HTMLInputElement>(null);
  const vcardInput = useRef<HTMLInputElement>(null);

  useEffect(() => setPickerSupported(contactPickerSupported()), []);

  const reset = () => {
    setText('');
    setImported([]);
    setSource(null);
    setGroup('');
    setError(null);
    setMode('text');
  };

  const rows = useMemo(() => (mode === 'text' ? parseGuestLines(text) : imported), [mode, text, imported]);
  const valid = rows.filter(isImportable);
  const withContact = valid.filter((row) => row.email || row.phone).length;
  const withIssues = rows.filter((row) => row.issues.length > 0).length;
  const tooMany = valid.length > IMPORT_MAX_ROWS;

  const loadRows = (list: ImportRow[], from: string) => {
    const unique = dedupeRows(list);
    if (unique.length === 0) {
      setError('Não encontrámos convidados neste ficheiro.');
      return;
    }
    setError(null);
    setImported(unique);
    setSource(from);
    const repeated = list.length - unique.length;
    if (repeated > 0) toast.info(`${repeated} ${repeated === 1 ? 'linha repetida foi ignorada' : 'linhas repetidas foram ignoradas'}.`);
  };

  const onExcelFile = async (file: File | undefined) => {
    if (!file) return;
    setReading(true);
    setError(null);
    try {
      loadRows(await readGuestSpreadsheet(file), file.name);
    } catch (e) {
      setError((e as Error).message || 'Não foi possível ler o ficheiro.');
    } finally {
      setReading(false);
      if (excelInput.current) excelInput.current.value = '';
    }
  };

  const onVCardFile = async (file: File | undefined) => {
    if (!file) return;
    setReading(true);
    setError(null);
    try {
      loadRows(parseVCard(await file.text()), file.name);
    } catch {
      setError('Não foi possível ler os contactos. Confirme que o ficheiro é um vCard (.vcf).');
    } finally {
      setReading(false);
      if (vcardInput.current) vcardInput.current.value = '';
    }
  };

  const pickContacts = async () => {
    setError(null);
    try {
      const picked = await pickPhoneContacts();
      if (picked.length === 0) return;
      // Escolher mais contactos acrescenta aos que já estavam
      loadRows([...imported, ...picked], 'Contactos do telefone');
    } catch (e) {
      if ((e as Error)?.name !== 'AbortError') setError('Não foi possível abrir os contactos do telefone.');
    }
  };

  const download = async () => {
    setDownloading(true);
    try {
      await downloadGuestTemplate();
    } catch {
      toast.error('Não foi possível gerar o modelo. Tente novamente.');
    } finally {
      setDownloading(false);
    }
  };

  const removeRow = (row: ImportRow) => setImported((list) => list.filter((item) => item !== row));

  const changeMode = (next: Mode) => {
    setMode(next);
    setError(null);
    setImported([]);
    setSource(null);
  };

  const save = async () => {
    if (valid.length === 0 || tooMany) return;
    setSaving(true);
    setError(null);
    try {
      const { data } = await guestsApi.importCSV(
        weddingId,
        valid.map(({ issues: _issues, ...row }) => ({ ...row, familyGroup: group.trim() || row.familyGroup || undefined })),
      );
      toast.success(`${data.count} ${data.count === 1 ? 'convidado adicionado' : 'convidados adicionados'}.`);
      onSaved();
      reset();
      onOpenChange(false);
    } catch (e) {
      setError(apiErrorMessage(e, 'Não foi possível adicionar os convidados.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next && !saving) reset();
        onOpenChange(next);
      }}
    >
      <DialogContent
        className="sm:max-w-2xl"
        title="Adicionar vários convidados"
        description="Escreva a lista, carregue um Excel ou importe dos contactos do telefone."
      >
        <div role="tablist" aria-label="Forma de adicionar" className="grid grid-cols-3 gap-1 rounded-full bg-blush-soft p-1 text-sm">
          {TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={mode === tab.value}
              onClick={() => changeMode(tab.value)}
              className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-full px-2 font-medium transition-colors ${
                mode === tab.value ? 'bg-white text-brand shadow-sm' : 'text-ink-soft hover:text-brand'
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>

        <div className="mt-4">
          {mode === 'text' && (
            <>
              <label htmlFor="bulk-guests" className="text-sm text-ink-soft">
                Um convidado por linha. Pode juntar o telemóvel ou o email depois de uma vírgula.
              </label>
              <textarea
                id="bulk-guests"
                rows={8}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={'Maria Fernandes, 923 456 789\nJoão Kiala, joao@exemplo.com\nAvó Teresa'}
                className="mt-2 w-full rounded-xl border border-hairline/80 bg-white px-3 py-2 font-mono text-base sm:text-sm focus:outline-none focus:ring-4 focus:ring-blush focus:border-brand/40"
              />
            </>
          )}

          {mode === 'excel' && !source && (
            <ol className="space-y-3 text-sm">
              <li className="rounded-2xl border border-hairline/70 p-4">
                <p className="font-medium">1. Descarregue o modelo</p>
                <p className="mt-1 text-ink-soft">
                  Um Excel com as colunas Nome, Apelido, Telemóvel, Email e Grupo ou família. Só o nome é obrigatório.
                </p>
                <Button variant="outline" className="mt-3 w-full sm:w-auto" onClick={download} disabled={downloading}>
                  <Download className="mr-2 h-4 w-4" />
                  {downloading ? 'A gerar...' : 'Descarregar modelo Excel'}
                </Button>
              </li>
              <li className="rounded-2xl border border-hairline/70 p-4">
                <p className="font-medium">2. Preencha e carregue o ficheiro</p>
                <p className="mt-1 text-ink-soft">Aceita .xlsx e .csv. Vê a lista antes de a adicionar.</p>
                <input
                  ref={excelInput}
                  type="file"
                  accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
                  className="sr-only"
                  onChange={(e) => onExcelFile(e.target.files?.[0])}
                  aria-label="Ficheiro Excel ou CSV"
                />
                <Button className="mt-3 w-full sm:w-auto" onClick={() => excelInput.current?.click()} disabled={reading}>
                  <Upload className="mr-2 h-4 w-4" />
                  {reading ? 'A ler...' : 'Carregar ficheiro'}
                </Button>
              </li>
            </ol>
          )}

          {mode === 'contacts' && !source && (
            <div className="space-y-3 text-sm">
              {pickerSupported && (
                <div className="rounded-2xl border border-hairline/70 p-4">
                  <p className="font-medium">Escolher dos contactos do telefone</p>
                  <p className="mt-1 text-ink-soft">Selecione as pessoas; trazemos o nome, o telemóvel e o email.</p>
                  <Button className="mt-3 w-full sm:w-auto" onClick={pickContacts}>
                    <Contact className="mr-2 h-4 w-4" />
                    Abrir contactos
                  </Button>
                </div>
              )}
              <div className="rounded-2xl border border-hairline/70 p-4">
                <p className="font-medium">{pickerSupported ? 'Ou carregue um ficheiro de contactos' : 'Carregar contactos (ficheiro .vcf)'}</p>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-ink-soft">
                  <li>
                    iPhone: na app Contactos, toque em Listas, mantenha o dedo numa lista (ou em Todos os contactos) e escolha
                    Exportar. Guarde o ficheiro e carregue-o aqui.
                  </li>
                  <li>Android: na app Contactos, use Gerir contactos e depois Exportar para ficheiro .vcf.</li>
                </ul>
                <input
                  ref={vcardInput}
                  type="file"
                  accept=".vcf,text/vcard,text/x-vcard"
                  className="sr-only"
                  onChange={(e) => onVCardFile(e.target.files?.[0])}
                  aria-label="Ficheiro de contactos vCard"
                />
                <Button
                  variant={pickerSupported ? 'outline' : 'default'}
                  className="mt-3 w-full sm:w-auto"
                  onClick={() => vcardInput.current?.click()}
                  disabled={reading}
                >
                  <Upload className="mr-2 h-4 w-4" />
                  {reading ? 'A ler...' : 'Carregar ficheiro .vcf'}
                </Button>
              </div>
            </div>
          )}

          {mode !== 'text' && source && (
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <p className="min-w-0 truncate text-ink-soft">
                  De <span className="font-medium text-ink">{source}</span>
                </p>
                <div className="flex gap-2">
                  {mode === 'contacts' && pickerSupported && (
                    <Button variant="ghost" size="sm" onClick={pickContacts}>
                      Escolher mais
                    </Button>
                  )}
                  <Button variant="ghost" size="sm" onClick={() => changeMode(mode)}>
                    Trocar ficheiro
                  </Button>
                </div>
              </div>
              <ul className="mt-2 max-h-[40dvh] divide-y divide-hairline/70 overflow-y-auto overscroll-contain rounded-2xl border border-hairline/70 sm:max-h-72">
                {rows.map((row, index) => (
                  <li key={index} className="flex items-start gap-2 px-3 py-2 text-sm">
                    <div className="min-w-0 flex-1">
                      <p className={`truncate font-medium ${isImportable(row) ? '' : 'text-rose-700'}`}>
                        {`${row.firstName} ${row.lastName}`.trim() || 'Sem nome'}
                        {row.familyGroup && <span className="ml-2 font-normal text-ink-soft">{row.familyGroup}</span>}
                      </p>
                      <p className="truncate text-xs text-ink-soft">{[row.phone, row.email].filter(Boolean).join(' · ') || 'Sem contacto'}</p>
                      {row.issues.map((issue) => (
                        <p key={issue} className="mt-0.5 flex items-start gap-1 text-xs text-amber-700">
                          <AlertTriangle className="mt-px h-3 w-3 shrink-0" aria-hidden />
                          <span className="break-words">{issue}</span>
                        </p>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeRow(row)}
                      className="-m-1 shrink-0 rounded-full p-2 text-ink-soft hover:bg-blush-soft hover:text-brand"
                      aria-label={`Tirar ${row.firstName || 'esta linha'} da lista`}
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {(mode === 'text' || source) && (
          <div className="mt-4">
            <label htmlFor="bulk-group" className="text-sm font-medium">
              Grupo ou família de todos <span className="font-normal text-ink-soft">(opcional{mode === 'excel' ? ', substitui o do ficheiro' : ''})</span>
            </label>
            <input
              id="bulk-group"
              list="bulk-groups"
              value={group}
              onChange={(e) => setGroup(e.target.value)}
              placeholder="Ex.: Colegas do noivo"
              className={fieldClass}
            />
            <datalist id="bulk-groups">
              {groups.map((g) => (
                <option key={g} value={g} />
              ))}
            </datalist>
          </div>
        )}

        {(mode === 'text' || source) && (
          <p className="mt-4 text-sm text-ink-soft" aria-live="polite">
            {valid.length === 0
              ? 'Ainda sem convidados.'
              : `${valid.length} ${valid.length === 1 ? 'convidado' : 'convidados'}, ${withContact} com contacto.`}
            {withIssues > 0 && ` ${withIssues} com avisos.`}
            {rows.length > valid.length && ` ${rows.length - valid.length} sem nome não ${rows.length - valid.length === 1 ? 'entra' : 'entram'}.`}
          </p>
        )}

        {tooMany && (
          <p role="alert" className="mt-3 rounded-md border border-blush-deep/60 bg-blush-soft px-3 py-2 text-sm text-rose-800">
            Pode adicionar até {IMPORT_MAX_ROWS} convidados de cada vez. Divida o ficheiro.
          </p>
        )}

        {error && (
          <p role="alert" className="mt-3 rounded-md border border-blush-deep/60 bg-blush-soft px-3 py-2 text-sm text-rose-800">
            {error}
          </p>
        )}

        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={save} disabled={saving || valid.length === 0 || tooMany}>
            {saving ? 'A adicionar...' : valid.length > 0 ? `Adicionar ${valid.length}` : 'Adicionar'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
