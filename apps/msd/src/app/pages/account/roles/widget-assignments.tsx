import type { DashboardWidgetRecord } from '../../../../api/rbac/roles';
import { renderCheckbox, renderTextField } from '../../../components/form-controls/form-controls';

interface WidgetAssignmentsProps {
  catalog: DashboardWidgetRecord[];
  selected: ReadonlyMap<string, number>;
  onToggle: (widgetId: string) => void;
  onOrderChange: (widgetId: string, order: number) => void;
  disabled?: boolean;
}

/** Dashboard widgets a role's members see on `/dashboard`, with a display order. */
export function WidgetAssignments({ catalog, selected, onToggle, onOrderChange, disabled }: WidgetAssignmentsProps) {
  if (catalog.length === 0) {
    return <p className="empty-state">No dashboard widgets have been created yet.</p>;
  }

  return (
    <ul className="entity-list">
      {catalog.map((widget) => {
        const order = selected.get(widget.id);
        const isChecked = order !== undefined;
        return (
          <li key={widget.id} className="widget-assign-row">
            {renderCheckbox({
              label: widget.title,
              className: 'widget-assign-row__label',
              checked: isChecked,
              disabled,
              onChange: () => onToggle(widget.id),
            })}
            {isChecked && (
              <div className="widget-assign-row__order">
                {renderTextField({
                  label: 'Order',
                  type: 'number',
                  min: 0,
                  value: String(order),
                  disabled,
                  onInput: (value) => onOrderChange(widget.id, Number(value) || 0),
                })}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
