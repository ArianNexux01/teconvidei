/**
 * Importação de convidados: modelo Excel gerado pela plataforma, leitura de Excel/CSV,
 * contactos do telefone (Contact Picker API ou ficheiro vCard) e validação das linhas.
 */
import { splitName } from '@/lib/guests';

export interface ImportRow {
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  familyGroup?: string;
  /** Problemas que impedem ou alteram a importação da linha. */
  issues: string[];
}

/** O mesmo limite da API (ImportGuestsDto). */
export const IMPORT_MAX_ROWS = 2000;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const TEMPLATE_COLUMNS = [
  { header: 'Nome', key: 'firstName', width: 22, note: 'Obrigatório. Pode escrever o nome completo aqui e deixar o apelido vazio.' },
  { header: 'Apelido', key: 'lastName', width: 22, note: 'Opcional.' },
  { header: 'Telemóvel', key: 'phone', width: 18, note: 'Opcional. Ex.: 923 456 789 ou +244 923 456 789. Recebe o convite por SMS.' },
  { header: 'Email', key: 'email', width: 30, note: 'Opcional. Recebe o convite por email.' },
  { header: 'Grupo ou família', key: 'familyGroup', width: 24, note: 'Opcional. Ex.: Família da noiva, Colegas do noivo.' },
] as const;

/** Nomes de coluna aceites (sem acentos, em minúsculas), para ficheiros que não seguem o modelo. */
const HEADER_ALIASES: Record<keyof Omit<ImportRow, 'issues'> | 'fullName', string[]> = {
  firstName: ['nome', 'primeiro nome', 'first name', 'firstname', 'nome proprio'],
  lastName: ['apelido', 'sobrenome', 'ultimo nome', 'last name', 'lastname', 'surname'],
  fullName: ['nome completo', 'full name', 'convidado', 'name'],
  phone: ['telemovel', 'telefone', 'celular', 'phone', 'mobile', 'numero', 'contacto', 'tel'],
  email: ['email', 'e-mail', 'correio eletronico', 'mail'],
  familyGroup: ['grupo ou familia', 'grupo', 'familia', 'group', 'family'],
};

function normalizeHeader(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\*/g, '')
    .trim()
    .toLowerCase();
}

function clean(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'object') {
    // Células do Excel com hiperligação, texto rico ou fórmula
    const cell = value as { text?: unknown; result?: unknown; richText?: { text: string }[]; hyperlink?: string };
    if (Array.isArray(cell.richText)) return cell.richText.map((part) => part.text).join('').trim();
    if (cell.text !== undefined) return clean(cell.text);
    if (cell.result !== undefined) return clean(cell.result);
    return '';
  }
  return String(value).replace(/^mailto:/i, '').trim();
}

/** Valida e normaliza uma linha; devolve null se não tiver nome nem contacto (linha vazia). */
export function buildRow(input: {
  firstName?: string;
  lastName?: string;
  fullName?: string;
  email?: string;
  phone?: string;
  familyGroup?: string;
}): ImportRow | null {
  let firstName = clean(input.firstName);
  let lastName = clean(input.lastName);
  const fullName = clean(input.fullName);
  if (!firstName && fullName) ({ firstName, lastName } = splitName(fullName));
  // Nome completo escrito na coluna "Nome" e apelido vazio: separa
  if (firstName && !lastName && /\s/.test(firstName)) ({ firstName, lastName } = splitName(firstName));

  let email = clean(input.email).toLowerCase() || undefined;
  let phone = clean(input.phone).replace(/^tel:/i, '') || undefined;
  const familyGroup = clean(input.familyGroup) || undefined;
  if (!firstName && !lastName && !email && !phone) return null;

  const issues: string[] = [];
  if (!firstName) issues.push('Falta o nome');
  if (email && !EMAIL_RE.test(email)) {
    issues.push(`Email inválido (${email}), fica sem email`);
    email = undefined;
  }
  if (phone && phone.replace(/\D/g, '').length < 9) {
    issues.push(`Telemóvel incompleto (${phone}), fica sem telemóvel`);
    phone = undefined;
  }

  return {
    firstName: firstName.slice(0, 100),
    lastName: lastName.slice(0, 100),
    email: email?.slice(0, 200),
    phone: phone?.slice(0, 40),
    familyGroup: familyGroup?.slice(0, 100),
    issues,
  };
}

/** Só as linhas com nome entram; as outras ficam na revisão como erro. */
export function isImportable(row: ImportRow): boolean {
  return !!row.firstName;
}

/** Junta linhas repetidas (mesmo nome e mesmo contacto). */
export function dedupeRows(rows: ImportRow[]): ImportRow[] {
  const seen = new Set<string>();
  return rows.filter((row) => {
    const key = [row.firstName, row.lastName, row.email ?? '', (row.phone ?? '').replace(/\D/g, '')].join('|').toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** Gera e descarrega o modelo Excel com as colunas que a plataforma lê. */
export async function downloadGuestTemplate(): Promise<void> {
  const ExcelJS = (await import('exceljs')).default;
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Te Convidei';

  const sheet = workbook.addWorksheet('Convidados', { views: [{ state: 'frozen', ySplit: 1 }] });
  sheet.columns = TEMPLATE_COLUMNS.map(({ header, key, width }) => ({ header, key, width }));

  const header = sheet.getRow(1);
  header.height = 22;
  header.eachCell((cell, col) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFA83A5A' } };
    cell.alignment = { vertical: 'middle' };
    cell.note = TEMPLATE_COLUMNS[col - 1].note;
  });

  // Telemóvel como texto: o Excel não apaga o "+" nem transforma o número
  sheet.getColumn('phone').numFmt = '@';
  for (let row = 2; row <= IMPORT_MAX_ROWS + 1; row++) {
    sheet.getCell(row, 4).dataValidation = {
      type: 'custom',
      allowBlank: true,
      formulae: [`ISNUMBER(SEARCH("@",D${row}))`],
      showErrorMessage: true,
      errorStyle: 'warning',
      errorTitle: 'Email',
      error: 'Este email parece incompleto.',
    };
  }

  const help = workbook.addWorksheet('Instruções');
  help.getColumn(1).width = 100;
  [
    'Como preencher',
    '',
    '1. Na folha "Convidados", escreva um convidado por linha, a partir da linha 2.',
    '2. Só o Nome é obrigatório. Pode escrever o nome completo na coluna Nome.',
    '3. Com telemóvel, o convidado recebe o convite por SMS; com email, recebe por email.',
    '4. Use o Grupo ou família para organizar a lista e as mesas (ex.: Família da noiva).',
    '5. Não mude os títulos da primeira linha. Guarde o ficheiro e carregue-o na plataforma.',
    '',
    `Máximo de ${IMPORT_MAX_ROWS} convidados por ficheiro.`,
  ].forEach((text, index) => {
    const cell = help.getCell(index + 1, 1);
    cell.value = text;
    if (index === 0) cell.font = { bold: true, size: 14 };
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'modelo-convidados-te-convidei.xlsx';
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

type ColumnMap = Partial<Record<keyof typeof HEADER_ALIASES, number>>;

function mapHeaders(headers: string[]): ColumnMap {
  const map: ColumnMap = {};
  headers.forEach((raw, index) => {
    const header = normalizeHeader(raw);
    if (!header) return;
    for (const [field, aliases] of Object.entries(HEADER_ALIASES) as [keyof typeof HEADER_ALIASES, string[]][]) {
      if (map[field] === undefined && aliases.includes(header)) {
        map[field] = index;
        return;
      }
    }
  });
  return map;
}

function rowsFromTable(table: unknown[][]): ImportRow[] {
  const headerIndex = table.findIndex((cells) => cells.some((cell) => clean(cell)));
  if (headerIndex < 0) return [];
  const map = mapHeaders(table[headerIndex].map((cell) => clean(cell)));
  if (map.firstName === undefined && map.fullName === undefined) {
    throw new Error('Não encontrámos a coluna "Nome". Use o modelo da plataforma ou dê o título "Nome" à coluna dos nomes.');
  }
  const pick = (cells: unknown[], field: keyof typeof HEADER_ALIASES) => {
    const index = map[field];
    return index === undefined ? undefined : clean(cells[index]);
  };
  return table
    .slice(headerIndex + 1)
    .map((cells) =>
      buildRow({
        firstName: pick(cells, 'firstName'),
        lastName: pick(cells, 'lastName'),
        fullName: pick(cells, 'fullName'),
        email: pick(cells, 'email'),
        phone: pick(cells, 'phone'),
        familyGroup: pick(cells, 'familyGroup'),
      }),
    )
    .filter((row): row is ImportRow => row !== null);
}

/** CSV simples com aspas; separador detetado (; do Excel em português, ou , ou tabulação). */
export function parseCsv(text: string): string[][] {
  const content = text.replace(/^﻿/, '');
  const firstLine = content.split(/\r?\n/, 1)[0] ?? '';
  const delimiter = [';', '\t', ','].reduce((best, candidate) =>
    firstLine.split(candidate).length > firstLine.split(best).length ? candidate : best,
  );
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < content.length; i++) {
    const char = content[i];
    if (quoted) {
      if (char === '"' && content[i + 1] === '"') {
        field += '"';
        i++;
      } else if (char === '"') quoted = false;
      else field += char;
    } else if (char === '"') quoted = true;
    else if (char === delimiter) {
      row.push(field);
      field = '';
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && content[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else field += char;
  }
  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

/** Lê um ficheiro .xlsx ou .csv e devolve as linhas já validadas. */
export async function readGuestSpreadsheet(file: File): Promise<ImportRow[]> {
  const name = file.name.toLowerCase();
  if (name.endsWith('.csv') || file.type === 'text/csv') {
    return rowsFromTable(parseCsv(await file.text()));
  }
  if (name.endsWith('.xls')) {
    throw new Error('Ficheiros .xls antigos não são suportados. No Excel, use "Guardar como" e escolha .xlsx.');
  }

  const ExcelJS = (await import('exceljs')).default;
  const workbook = new ExcelJS.Workbook();
  try {
    await workbook.xlsx.load(await file.arrayBuffer());
  } catch {
    throw new Error('Não foi possível ler o ficheiro. Confirme que é um Excel (.xlsx) ou CSV.');
  }
  // A folha "Convidados" do modelo; noutro ficheiro, a primeira folha com dados
  const sheet =
    workbook.getWorksheet('Convidados') ?? workbook.worksheets.find((candidate) => candidate.actualRowCount > 0);
  if (!sheet) return [];

  const table: unknown[][] = [];
  sheet.eachRow({ includeEmpty: false }, (row) => {
    const values = row.values as unknown[];
    // row.values começa no índice 1
    table.push(Array.isArray(values) ? values.slice(1) : []);
  });
  return rowsFromTable(table);
}

/** Contactos do telefone: lê um ficheiro vCard (.vcf), como o que o iPhone e o Android exportam. */
export function parseVCard(text: string): ImportRow[] {
  // Linhas dobradas (continuação começa por espaço ou tabulação)
  const unfolded = text.replace(/\r?\n[ \t]/g, '');
  const cards = unfolded.split(/BEGIN:VCARD/i).slice(1);
  return cards
    .map((card) => {
      const lines = card.split(/\r?\n/);
      const value = (prop: string) => {
        const line = lines.find((l) => new RegExp(`^(item\\d+\\.)?${prop}[;:]`, 'i').test(l));
        if (!line) return '';
        return decodeVCardValue(line.slice(line.indexOf(':') + 1), /ENCODING=QUOTED-PRINTABLE/i.test(line));
      };
      const n = value('N').split(';');
      const fullName = value('FN');
      const phone = preferredValue(lines, 'TEL');
      const email = preferredValue(lines, 'EMAIL');
      return buildRow({
        firstName: n[1]?.trim() || undefined,
        lastName: n[0]?.trim() || undefined,
        fullName: fullName || value('ORG').split(';')[0],
        phone,
        email,
      });
    })
    .filter((row): row is ImportRow => row !== null);
}

/** Entre vários telefones ou emails, prefere o marcado como preferido ou o telemóvel. */
function preferredValue(lines: string[], prop: string): string | undefined {
  const matches = lines.filter((l) => new RegExp(`^(item\\d+\\.)?${prop}[;:]`, 'i').test(l));
  if (matches.length === 0) return undefined;
  const best =
    matches.find((l) => /PREF/i.test(l.slice(0, l.indexOf(':')))) ??
    matches.find((l) => /CELL|MOBILE/i.test(l.slice(0, l.indexOf(':')))) ??
    matches[0];
  return decodeVCardValue(best.slice(best.indexOf(':') + 1), /ENCODING=QUOTED-PRINTABLE/i.test(best));
}

function decodeVCardValue(raw: string, quotedPrintable: boolean): string {
  let value = raw;
  if (quotedPrintable) {
    try {
      const bytes = value
        .replace(/=\r?\n/g, '')
        .split(/(=[0-9A-F]{2})/i)
        .flatMap((part) =>
          /^=[0-9A-F]{2}$/i.test(part) ? [parseInt(part.slice(1), 16)] : Array.from(new TextEncoder().encode(part)),
        );
      value = new TextDecoder().decode(new Uint8Array(bytes));
    } catch {
      /* mantém o texto original */
    }
  }
  return value.replace(/\\,/g, ',').replace(/\\;/g, ';').replace(/\\n/gi, ' ').trim();
}

interface PickedContact {
  name?: string[];
  tel?: string[];
  email?: string[];
}

/** Seletor de contactos nativo (Chrome em Android). No iPhone não existe: use um ficheiro vCard. */
export function contactPickerSupported(): boolean {
  return typeof navigator !== 'undefined' && 'contacts' in navigator && typeof window !== 'undefined' && 'ContactsManager' in window;
}

export async function pickPhoneContacts(): Promise<ImportRow[]> {
  const contacts = (navigator as unknown as { contacts: { select: (props: string[], opts: { multiple: boolean }) => Promise<PickedContact[]> } })
    .contacts;
  const picked = await contacts.select(['name', 'tel', 'email'], { multiple: true });
  return picked
    .map((contact) =>
      buildRow({
        fullName: contact.name?.[0],
        phone: contact.tel?.[0],
        email: contact.email?.[0],
      }),
    )
    .filter((row): row is ImportRow => row !== null);
}
