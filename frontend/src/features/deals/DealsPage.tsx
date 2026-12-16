import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { useDeals } from '../../api/hooks';
import type { Deal } from '../../api/types';
import { ConfirmDelete } from '../../components/ConfirmDelete';
import { DataTable } from '../../components/DataTable';
import { Loaded } from '../../components/states';
import { Button, PageHeader, Panel } from '../../components/ui';
import { DealForm } from './DealForm';
import { dealColumns } from './columns';

export function DealsPage() {
  const query = useDeals();
  const [editing, setEditing] = useState<Deal | null>(null);
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState<number | null>(null);
  const columns = useMemo(() => dealColumns(), []);

  return (
    <>
      <PageHeader
        title="Deals"
        sub="Potential sales, with their stage, value and close date"
        actions={
          <Button variant="primary" onClick={() => setAdding(true)}>
            <Plus size={16} aria-hidden="true" /> Add deal
          </Button>
        }
      />
      <Loaded query={query} label="deals">
        {(deals) => (
          <Panel aria-label="Deals table">
            <DataTable
              data={deals}
              columns={columns}
              noun="deals"
              rowName={(d) => d.name}
              rowHref={(d) => `/deals/${d.id}`}
              onEdit={setEditing}
              onDelete={(d) => setDeleting(d.id)}
              onAdd={() => setAdding(true)}
              addLabel="Add deal"
              initialSort={[{ id: 'stage', desc: false }]}
            />
          </Panel>
        )}
      </Loaded>
      <DealForm
        open={adding || !!editing}
        deal={editing}
        onOpenChange={(open) => {
          if (!open) {
            setAdding(false);
            setEditing(null);
          }
        }}
      />
      <ConfirmDelete kind="deal" id={deleting} onClose={() => setDeleting(null)} />
    </>
  );
}
