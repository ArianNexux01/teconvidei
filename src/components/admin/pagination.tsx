'use client';

export function Pagination({
  page,
  total,
  limit,
  onChange,
}: {
  page: number;
  total: number;
  limit: number;
  onChange: (page: number) => void;
}) {
  const pages = Math.max(Math.ceil(total / limit), 1);
  const from = total === 0 ? 0 : (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);

  const button =
    'rounded-md border border-gray-200 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40';

  return (
    <div className="flex items-center justify-between gap-4 pt-4 text-sm text-gray-600">
      <span>
        {from}-{to} de {total}
      </span>
      <div className="flex items-center gap-2">
        <button type="button" className={button} disabled={page <= 1} onClick={() => onChange(page - 1)}>
          Anterior
        </button>
        <span className="tabular-nums">
          {page} / {pages}
        </span>
        <button type="button" className={button} disabled={page >= pages} onClick={() => onChange(page + 1)}>
          Seguinte
        </button>
      </div>
    </div>
  );
}
