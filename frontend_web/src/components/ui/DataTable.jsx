import React, { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { Loader } from './Loader';
import { EmptyState } from './Display';

const normalize = (v) =>
  String(v ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

/**
 * Tableau des maquettes : en-tête gris clair, lignes blanches séparées.
 * Les colonnes `filterable` affichent la loupe de la maquette, qui ouvre
 * un champ de recherche propre à la colonne.
 */
export const DataTable = ({
  columns,
  rows,
  rowKey = (row) => row.id,
  loading,
  empty,
  onRowClick,
  selectedKey,
  minWidth = 720,
  className = '',
}) => {
  const [filters, setFilters] = useState({});
  const [openFilter, setOpenFilter] = useState(null);

  const filtered = useMemo(() => {
    const active = Object.entries(filters).filter(([, v]) => v);
    if (!active.length) return rows;
    return rows.filter((row) =>
      active.every(([key, term]) => {
        const col = columns.find((c) => c.key === key);
        const value = col?.filterValue ? col.filterValue(row) : row[key];
        return normalize(value).includes(normalize(term));
      })
    );
  }, [rows, filters, columns]);

  return (
    <div className={`overflow-hidden rounded-2xl border border-line bg-white ${className}`}>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm" style={{ minWidth }}>
          <thead>
            <tr className="bg-page">
              {columns.map((col) => (
                <th key={col.key} scope="col" className={`h-[50px] whitespace-nowrap px-4 text-[13px] font-semibold text-ink first:pl-5 ${col.headerClassName || ''}`}>
                  {col.filterable && openFilter === col.key ? (
                    <div className="flex items-center gap-1">
                      <input
                        autoFocus
                        value={filters[col.key] || ''}
                        onChange={(e) => setFilters((f) => ({ ...f, [col.key]: e.target.value }))}
                        onKeyDown={(e) => e.key === 'Escape' && setOpenFilter(null)}
                        placeholder={col.header}
                        aria-label={`Filtrer par ${col.header}`}
                        className="h-8 w-full min-w-[90px] rounded-lg border border-line bg-white px-2.5 text-[13px] font-normal outline-none focus:border-brand"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setFilters((f) => ({ ...f, [col.key]: '' }));
                          setOpenFilter(null);
                        }}
                        className="rounded p-1 text-ink-muted hover:text-ink"
                        aria-label="Effacer le filtre"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <span className="inline-flex items-center gap-1.5">
                      {col.header}
                      {col.filterable && (
                        <button
                          type="button"
                          onClick={() => setOpenFilter(col.key)}
                          className={`rounded p-0.5 hover:text-ink ${filters[col.key] ? 'text-brand' : 'text-ink-muted'}`}
                          aria-label={`Rechercher par ${col.header}`}
                        >
                          <Search className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </span>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {!loading &&
              filtered.map((row) => {
                const key = rowKey(row);
                const selected = selectedKey != null && key === selectedKey;
                return (
                  <tr
                    key={key}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    className={`border-t border-line transition-colors ${onRowClick ? 'cursor-pointer hover:bg-page/60' : ''} ${selected ? 'bg-page' : ''}`}
                  >
                    {columns.map((col) => (
                      <td key={col.key} className={`h-[58px] px-4 align-middle first:pl-5 ${col.className || 'text-ink-muted'}`}>
                        {col.render ? col.render(row) : row[col.key] ?? '—'}
                      </td>
                    ))}
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>
      {loading && <Loader />}
      {!loading && filtered.length === 0 && (
        <EmptyState title={rows.length ? 'Aucun résultat pour ces filtres' : empty?.title || 'Aucun élément'}>
          {rows.length ? 'Modifiez ou effacez vos critères de recherche.' : empty?.text}
        </EmptyState>
      )}
    </div>
  );
};

/** Boutons d'action alignés d'une ligne de tableau (ne déclenchent pas onRowClick). */
export const RowActions = ({ children }) => (
  // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions
  <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
    {children}
  </div>
);
