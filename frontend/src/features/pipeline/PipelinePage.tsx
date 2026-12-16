import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  closestCorners,
  getFirstCollision,
  pointerWithin,
  rectIntersection,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type Announcements,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
  type KeyboardCoordinateGetter,
  type UniqueIdentifier,
} from '@dnd-kit/core';
import { arrayMove, sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { Plus } from 'lucide-react';
import { useDeals, useMoveDeal } from '../../api/hooks';
import type { Deal } from '../../api/types';
import { Loaded } from '../../components/states';
import { Button, PageHeader } from '../../components/ui';
import { formatMoney } from '../../lib/format';
import { STAGE, STAGES, isOpenStage, type StageId } from '../../lib/stages';
import { DealForm } from '../deals/DealForm';
import { column, openSummary } from './board';
import { DealCard } from './DealCard';
import { StageColumn } from './StageColumn';
import styles from './Pipeline.module.css';

type Columns = Record<StageId, number[]>;

const COLUMN_PREFIX = 'column:';

function group(deals: Deal[]): Columns {
  return Object.fromEntries(STAGES.map((s) => [s.id, column(deals, s.id).map((d) => d.id)])) as Columns;
}

export function PipelinePage() {
  const query = useDeals();
  const [adding, setAdding] = useState<StageId | null>(null);
  return (
    <>
      <PageHeader
        title="Pipeline"
        sub="Drag a card to change its stage or its place in a column"
        actions={
          <Button variant="primary" onClick={() => setAdding('new')}>
            <Plus size={16} aria-hidden="true" /> Add deal
          </Button>
        }
      />
      <Loaded query={query} label="pipeline">
        {(deals) => <Board deals={deals} onAdd={setAdding} />}
      </Loaded>
      <DealForm open={!!adding} stage={adding ?? undefined} onOpenChange={(open) => !open && setAdding(null)} />
    </>
  );
}

function Board({ deals, onAdd }: { deals: Deal[]; onAdd: (stage: StageId) => void }) {
  const move = useMoveDeal();
  const base = useMemo(() => group(deals), [deals]);
  const byId = useMemo(() => new Map(deals.map((d) => [d.id, d])), [deals]);
  // While dragging (and until the moved data arrives) the board shows this instead of `base`.
  const [override, setOverride] = useState<Columns | null>(null);
  const [activeId, setActiveId] = useState<number | null>(null);
  // A dropped card stays in view until the moved data arrives with its new close date.
  const [droppedId, setDroppedId] = useState<number | null>(null);
  const [expanded, setExpanded] = useState<Partial<Record<StageId, boolean>>>({});
  const columns = override ?? base;

  // New data (the optimistic move, or a refresh) replaces the drag's own picture of the board,
  // unless a card is being dragged. Adjusted while rendering, as React recommends for state that follows a prop.
  const [shownDeals, setShownDeals] = useState(deals);
  if (deals !== shownDeals) {
    setShownDeals(deals);
    if (activeId === null) {
      setOverride(null);
      setDroppedId(null);
    }
  }

  // The collision and keyboard handlers run outside render, so they read the columns through a ref.
  const columnsRef = useRef(columns);
  useLayoutEffect(() => {
    columnsRef.current = columns;
  }, [columns]);
  const lastOverId = useRef<UniqueIdentifier | null>(null);
  const recentlyMoved = useRef(false);

  // After a card changes column the layout shifts under the pointer. Hold the last
  // target for a frame so the card can't flip back and forth between two columns.
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      recentlyMoved.current = false;
    });
    return () => cancelAnimationFrame(frame);
  }, [columns]);

  /** The pointer decides first; over a column, aim at its nearest card (after dnd-kit's multi-container example). */
  const collisionDetection: CollisionDetection = useCallback((args) => {
    if (recentlyMoved.current && lastOverId.current != null) return [{ id: lastOverId.current }];
    const pointer = pointerWithin(args);
    const hits = pointer.length > 0 ? pointer : rectIntersection(args);
    let overId = getFirstCollision(hits, 'id');
    if (overId != null && String(overId).startsWith(COLUMN_PREFIX)) {
      const items = columnsRef.current[String(overId).slice(COLUMN_PREFIX.length) as StageId];
      const inside = args.droppableContainers.filter((c) => c.id !== args.active.id && items.includes(Number(c.id)));
      if (inside.length > 0) overId = closestCorners({ ...args, droppableContainers: inside })[0]?.id ?? overId;
    }
    if (overId != null) {
      lastOverId.current = overId;
      return [{ id: overId }];
    }
    return lastOverId.current != null ? [{ id: lastOverId.current }] : [];
  }, []);

  /**
   * Keyboard moves: up and down move within a column, left and right move to the
   * neighbouring stage. The card lands near the top of that column.
   */
  const coordinateGetter: KeyboardCoordinateGetter = (event, args) => {
    if (event.code !== 'ArrowLeft' && event.code !== 'ArrowRight') return sortableKeyboardCoordinates(event, args);
    event.preventDefault();
    const { active, over, droppableRects, collisionRect } = args.context;
    if (!active || !collisionRect) return undefined;
    const current = (over && containerOf(over.id, columnsRef.current)) || containerOf(active.id, columnsRef.current);
    const next = STAGES[STAGES.findIndex((s) => s.id === current) + (event.code === 'ArrowRight' ? 1 : -1)];
    const rect = next && droppableRects.get(`${COLUMN_PREFIX}${next.id}`);
    if (!rect) return undefined;
    return { x: rect.left + (rect.width - collisionRect.width) / 2, y: rect.top + 80 };
  };

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter }),
  );

  const containerOf = (id: UniqueIdentifier, cols: Columns = columns): StageId | null => {
    if (typeof id === 'string' && id.startsWith(COLUMN_PREFIX)) return id.slice(COLUMN_PREFIX.length) as StageId;
    return (STAGES.find((s) => cols[s.id].includes(Number(id)))?.id ?? null) as StageId | null;
  };

  const onDragStart = ({ active }: DragStartEvent) => {
    lastOverId.current = active.id;
    setActiveId(Number(active.id));
    setOverride(base);
  };

  const onDragOver = ({ active, over }: DragOverEvent) => {
    if (!over) return;
    const from = containerOf(active.id);
    const to = containerOf(over.id);
    if (!from || !to || from === to) return;
    setOverride((current) => {
      const cols = current ?? base;
      const id = Number(active.id);
      const target = cols[to].filter((x) => x !== id);
      // Won and Lost take new cards at the top (spec P-6).
      let index = isOpenStage(to) ? target.length : 0;
      if (isOpenStage(to) && !String(over.id).startsWith(COLUMN_PREFIX)) {
        const overIndex = target.indexOf(Number(over.id));
        if (overIndex >= 0) index = overIndex;
      }
      target.splice(index, 0, id);
      recentlyMoved.current = true;
      return { ...cols, [from]: cols[from].filter((x) => x !== id), [to]: target };
    });
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    const id = Number(active.id);
    setActiveId(null);
    const card = byId.get(id);
    const cols = override ?? base;
    const to = over ? containerOf(over.id, cols) : null;
    if (!card || !over || !to) {
      setOverride(null);
      return;
    }
    let list = cols[to];
    if (!String(over.id).startsWith(COLUMN_PREFIX)) {
      const from = list.indexOf(id);
      const target = list.indexOf(Number(over.id));
      if (from >= 0 && target >= 0 && from !== target) list = arrayMove(list, from, target);
    }
    const index = list.indexOf(id);
    const finalCols = { ...cols, [to]: list };
    if (to === card.stage && index === base[to].indexOf(id)) {
      setOverride(null);
      return;
    }
    setOverride(finalCols);
    setDroppedId(id);
    move.mutate({ id, stage: to, index });
  };

  const onDragCancel = () => {
    setActiveId(null);
    setOverride(null);
  };

  const name = (id: UniqueIdentifier) => byId.get(Number(id))?.name ?? 'the card';
  const place = (id: UniqueIdentifier | undefined) => {
    if (id === undefined) return '';
    const stage = containerOf(id);
    if (!stage) return '';
    const index = typeof id === 'string' ? columns[stage].length : columns[stage].indexOf(Number(id)) + 1;
    return `${STAGE[stage].label}, position ${Math.max(index, 1)}`;
  };
  const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up ${name(active.id)}.`,
    onDragOver: ({ active, over }) =>
      over ? `${name(active.id)} is over ${place(over.id)}.` : `${name(active.id)} is not over a column.`,
    onDragEnd: ({ active, over }) =>
      over ? `${name(active.id)} dropped in ${place(over.id)}.` : `${name(active.id)} put back.`,
    onDragCancel: ({ active }) => `Moving ${name(active.id)} was cancelled.`,
  };

  const totals = openSummary(deals);
  const active = activeId !== null ? byId.get(activeId) : undefined;

  return (
    <>
      <div className={styles.summary} aria-label="Open pipeline totals">
        <div>
          <span>Open deals</span>
          <b data-testid="board-open-count">{totals.count}</b>
        </div>
        <div>
          <span>Open value</span>
          <b data-testid="board-open-value">{formatMoney(totals.value)}</b>
        </div>
        <div>
          <span>Expected revenue</span>
          <b data-testid="board-expected">{formatMoney(totals.expected)}</b>
        </div>
      </div>
      <DndContext
        sensors={sensors}
        collisionDetection={collisionDetection}
        onDragStart={onDragStart}
        onDragOver={onDragOver}
        onDragEnd={onDragEnd}
        onDragCancel={onDragCancel}
        accessibility={{
          announcements,
          screenReaderInstructions: {
            draggable:
              'To move a deal, press space or enter. Use left and right to change its stage and up and down to change its place, then press space or enter to drop it, or escape to cancel.',
          },
        }}
      >
        <div className={styles.board}>
          {STAGES.map((s) => {
            const ids = columns[s.id];
            const all = deals.filter((d) => d.stage === s.id);
            const limit = !s.open && !expanded[s.id] ? 4 : Infinity;
            return (
              <StageColumn
                key={s.id}
                stage={s}
                droppableId={`${COLUMN_PREFIX}${s.id}`}
                deals={ids.map((i) => byId.get(i)!).filter(Boolean)}
                totalsFrom={all}
                limit={limit}
                onShowAll={() => setExpanded((e) => ({ ...e, [s.id]: !e[s.id] }))}
                expanded={!!expanded[s.id]}
                pinnedId={activeId ?? droppedId}
                onAdd={() => onAdd(s.id)}
              />
            );
          })}
        </div>
        <DragOverlay>{active ? <DealCard deal={active} overlay /> : null}</DragOverlay>
      </DndContext>
    </>
  );
}
