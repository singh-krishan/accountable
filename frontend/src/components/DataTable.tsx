import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type Row,
  type SortingState,
} from '@tanstack/react-table';
import { ArrowDown, ArrowUp, ChevronsUpDown, Pencil, Search, Trash2 } from 'lucide-react';
import { EmptyState, IconButton } from './ui';
import styles from './DataTable.module.css';

declare module '@tanstack/react-table' {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ColumnMeta<TData, TValue> {
    numeric?: boolean;
  }
}

const collator = new Intl.Collator('en', { sensitivity: 'base', numeric: true });

/** Numbers by size, text ignoring case, and empty cells last whichever way the column sorts. */
function smartSort<T>(a: Row<T>, b: Row<T>, columnId: string): number {
  const x = a.getValue(columnId);
  const y = b.getValue(columnId);
  if (typeof x === 'number' && typeof y === 'number') return x - y;
  return collator.compare(String(x ?? ''), String(y ?? ''));
}

export interface DataTableProps<T> {
  data: T[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  columns: ColumnDef<T, any>[];
  /** Plural noun for messages, such as "organizations". */
  noun: string;
  rowName: (row: T) => string;
  rowHref?: (row: T) => string;
  onEdit?: (row: T) => void;
  onDelete?: (row: T) => void;
  onAdd?: () => void;
  addLabel?: string;
  searchable?: boolean;
  toolbar?: ReactNode;
  initialSort?: SortingState;
  emptyText?: string;
}

/**
 * A table with search, sorting by heading and edit/delete on each row (spec T-1 to T-6).
 */
export function DataTable<T>({
  data,
  columns,
  noun,
  rowName,
  rowHref,
  onEdit,
  onDelete,
  onAdd,
  addLabel,
  searchable = true,
  toolbar,
  initialSort = [],
  emptyText,
}: DataTableProps<T>) {
  const [sorting, setSorting] = useState<SortingState>(initialSort);
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const table = useReactTable({
    data,
    columns,
    state: { sorting, globalFilter: query },
    onSortingChange: setSorting,
    onGlobalFilterChange: setQuery,
    globalFilterFn: 'includesString',
    sortDescFirst: false,
    defaultColumn: { sortingFn: smartSort, sortUndefined: 'last' },
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  });
  const rows = table.getRowModel().rows;
  const hasActions = !!(onEdit || onDelete);

  return (
    <div className={styles.wrap}>
      {(searchable || toolbar) && (
        <div className={styles.toolbar}>
          {searchable && (
            <label className={styles.search}>
              <Search size={16} aria-hidden="true" />
              <span className="visually-hidden">Search {noun}</span>
              <input
                type="search"
                placeholder={`Search ${noun}`}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
          )}
          {toolbar}
        </div>
      )}
      {data.length === 0 ? (
        <EmptyState
          action={
            onAdd && addLabel ? (
              <button type="button" className={styles.addLink} onClick={onAdd}>
                {addLabel}
              </button>
            ) : undefined
          }
        >
          {emptyText ?? `No ${noun} yet.`}
        </EmptyState>
      ) : rows.length === 0 ? (
        <EmptyState>
          No {noun} match “{query}”.
        </EmptyState>
      ) : (
        <div className={styles.scroll}>
          <table className={styles.table}>
            <thead>
              {table.getHeaderGroups().map((group) => (
                <tr key={group.id}>
                  {group.headers.map((header) => {
                    const sorted = header.column.getIsSorted();
                    const numeric = header.column.columnDef.meta?.numeric;
                    return (
                      <th
                        key={header.id}
                        className={numeric ? styles.numeric : undefined}
                        aria-sort={sorted === 'asc' ? 'ascending' : sorted === 'desc' ? 'descending' : 'none'}
                      >
                        {header.column.getCanSort() ? (
                          <button
                            type="button"
                            className={styles.sort}
                            onClick={header.column.getToggleSortingHandler()}
                          >
                            {flexRender(header.column.columnDef.header, header.getContext())}
                            {sorted === 'asc' ? (
                              <ArrowUp size={13} aria-hidden="true" />
                            ) : sorted === 'desc' ? (
                              <ArrowDown size={13} aria-hidden="true" />
                            ) : (
                              <ChevronsUpDown size={13} aria-hidden="true" className={styles.idle} />
                            )}
                          </button>
                        ) : (
                          flexRender(header.column.columnDef.header, header.getContext())
                        )}
                      </th>
                    );
                  })}
                  {hasActions && (
                    <th className={styles.actionsHead}>
                      <span className="visually-hidden">Actions</span>
                    </th>
                  )}
                </tr>
              ))}
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr
                  key={row.id}
                  className={rowHref ? styles.clickable : undefined}
                  onClick={(event) => {
                    if (!rowHref || (event.target as HTMLElement).closest('a, button, input')) return;
                    navigate(rowHref(row.original));
                  }}
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className={cell.column.columnDef.meta?.numeric ? styles.numeric : undefined}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                  {hasActions && (
                    <td className={styles.actions}>
                      {onEdit && (
                        <IconButton label={`Edit ${rowName(row.original)}`} onClick={() => onEdit(row.original)}>
                          <Pencil size={15} aria-hidden="true" />
                        </IconButton>
                      )}
                      {onDelete && (
                        <IconButton
                          label={`Delete ${rowName(row.original)}`}
                          danger
                          onClick={() => onDelete(row.original)}
                        >
                          <Trash2 size={15} aria-hidden="true" />
                        </IconButton>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
