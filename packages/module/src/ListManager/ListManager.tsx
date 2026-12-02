import type { FunctionComponent } from 'react';
import { useState, useEffect } from 'react';
import {
  DataList,
  DataListItem,
  DataListItemRow,
  DataListCheck,
  DataListControl,
  DataListCell,
  DataListItemCells,
  Button,
  ButtonVariant,
  ActionList,
  ActionListItem,
  ActionListGroup,
} from '@patternfly/react-core';
import { DragDropSort, Droppable, DraggableObject } from '@patternfly/react-drag-drop';
import BulkSelect, { BulkSelectValue } from '../BulkSelect';

export interface ListManagerItem {
  /** Internal identifier of a column by which table displayed columns are filtered. */
  key: string;
  /** The actual display name of the column possibly with a tooltip or icon. */
  title: React.ReactNode;
  /** If user changes checkboxes, the component will send back column array with this property altered. */
  isSelected?: boolean;
  /** Set to false if the column should be hidden initially */
  isShownByDefault: boolean;
  /** The checkbox will be disabled, this is applicable to columns which should not be toggleable by user */
  isUntoggleable?: boolean;
  /** Keep this column at its current position when columns are reordered */
  isSticky?: boolean;
}

export interface ListManagerProps {
  /** Current column state */
  columns: ListManagerItem[];
  /** Custom OUIA ID */
  ouiaId?: string | number;
  /** Callback when a column is selected or deselected */
  onSelect?: (column: ListManagerItem) => void;
  /** Callback when all columns are selected or deselected */
  onSelectAll?: (columns: ListManagerItem[]) => void;
  /** Callback when the column order changes */
  onOrderChange?: (columns: ListManagerItem[]) => void;
  /** Callback to save the column state */
  onSave?: (columns: ListManagerItem[]) => void;
  /** Callback to close the modal */
  onCancel?: () => void;
  /** Enable drag and drop functionality for reordering items */
  enableDragDrop?: boolean;
  /** Custom aria-label for the DataList */
  dataListAriaLabel?: string;
  /** Custom label for the save button */
  saveLabel?: string;
  /** Custom label for the cancel button */
  cancelLabel?: string;
  /** Additional props for BulkSelect */
  bulkSelectProps?: Partial<Omit<React.ComponentProps<typeof BulkSelect>, 'selectedCount' | 'totalCount' | 'onSelect' | 'pageSelected' | 'pagePartiallySelected'>>;
}

const ListManager: FunctionComponent<ListManagerProps> = (
  { columns,
    ouiaId = 'Column',
    onSelect,
    onSelectAll,
    onOrderChange,
    onSave,
    onCancel,
    saveLabel = 'Save',
    cancelLabel = 'Cancel',
    bulkSelectProps,
    enableDragDrop = true,
    dataListAriaLabel = 'Selected columns' }: ListManagerProps) => {

  const [ currentColumns, setCurrentColumns ] = useState(
    () => columns.map(column => ({ ...column, isSelected: column.isSelected ?? column.isShownByDefault, id: column.key }))
  );

  // Sync with columns prop when it changes
  useEffect(() => {
    setCurrentColumns(columns.map(column => ({ ...column, isSelected: column.isSelected ?? column.isShownByDefault, id: column.key })));
  }, [ columns ]);


  const handleChange = (columnKey: string) => {
    const newColumns = [ ...currentColumns ];
    const index = newColumns.findIndex(col => col.key === columnKey);
    if (index === -1) {return;}

    const changedColumn = { ...newColumns[index] };
    changedColumn.isSelected = !changedColumn.isSelected;
    newColumns[index] = changedColumn;

    setCurrentColumns(newColumns);
    onSelect?.(changedColumn);
  };

  const onDrag = (_event: unknown, newOrder: DraggableObject[]) => {
    const reorderedColumns = newOrder.map((item: DraggableObject) => {
      const found = currentColumns.find(c => c.key === String(item.id));
      if (!found) {
        throw new Error(`Column with key ${item.id} not found`);
      }
      return found;
    });

    // Sticky columns reserve their current positions. Reorder only the remaining columns.
    const reorderedNonStickyColumns = reorderedColumns.filter(column => !column.isSticky);
    let nonStickyIndex = 0;
    const newColumns = currentColumns.map(column => (
      column.isSticky ? column : reorderedNonStickyColumns[nonStickyIndex++]
    ));
    setCurrentColumns(newColumns);
    onOrderChange?.(newColumns);
  };

  const handleSave = () => {
    onSave?.(currentColumns);
  };

  const handleBulkSelect = (value: BulkSelectValue) => {
    const allSelected = value === 'all' || value === 'page';
    handleSelectAll(allSelected);
  };

  const handleSelectAll = (select = true) => {
    const newColumns = currentColumns.map(c => ({ ...c, isSelected: c.isUntoggleable ? c.isSelected : select }));
    setCurrentColumns(newColumns);
    onSelectAll?.(newColumns);
  };

  const renderColumnCheck = (column: ListManagerItem & { id: string }, index: number, otherControls = false) => (
    <DataListCheck
      data-testid={`column-check-${column.key}`}
      otherControls={otherControls}
      isChecked={column.isSelected}
      onChange={() => handleChange(column.key)}
      isDisabled={column.isUntoggleable}
      ouiaId={`${ouiaId}-column-${index}-checkbox`}
      id={`${ouiaId}-column-${index}-checkbox`}
      aria-labelledby={`${ouiaId}-column-${index}-label`}
    />
  );

  const renderColumnCells = (column: ListManagerItem & { id: string }, index: number) => (
    <DataListItemCells
      dataListCells={[
        <DataListCell key={column.key} data-ouia-component-id={`${ouiaId}-column-${index}-label`}>
          <label htmlFor={`${ouiaId}-column-${index}-checkbox`}>
            {column.title}
          </label>
        </DataListCell>
      ]}
    />
  );

  const renderDataListItem = (column: ListManagerItem & { id: string }, index: number) => (
    <DataListItemRow key={column.key}>
      {renderColumnCheck(column, index)}
      {renderColumnCells(column, index)}
    </DataListItemRow>
  );

  const renderDraggableDataListItem = (column: ListManagerItem & { id: string }, index: number) => (
    <>
      <DataListControl>
        {renderColumnCheck(column, index, true)}
      </DataListControl>
      {renderColumnCells(column, index)}
    </>
  );

  return (
    <>
      <div style={{ paddingBlockEnd: 'var(--pf-t--global--spacer--md)' }}>
        <BulkSelect
          {...bulkSelectProps}
          canSelectAll
          isDataPaginated={false}
          selectedCount={currentColumns.filter(({ isSelected }) => isSelected).length}
          totalCount={currentColumns.length}
          onSelect={handleBulkSelect}
          pageSelected={currentColumns.every((item) => item.isSelected)}
          pagePartiallySelected={
            currentColumns.some((item) => item.isSelected) && !currentColumns.every((item) => item.isSelected)
          }
        />
      </div>
      {enableDragDrop ? (
        <DragDropSort
          variant="DataList"
          items={currentColumns.map((column, index) => ({ id: column.key, content: renderDraggableDataListItem(column, index) }))}
          onDrop={onDrag}
          overlayProps={{ isCompact: true }}
        >
          <Droppable
            items={currentColumns.map((column) =>
              // eslint-disable-next-line no-console
              ({ id: column.key, content: column.title })
            )}
            wrapper={<DataList aria-label={dataListAriaLabel} isCompact data-ouia-component-id={`${ouiaId}-column-list`}/>}
          />
        </DragDropSort>
      ) : (
        <DataList aria-label={dataListAriaLabel} isCompact data-ouia-component-id={`${ouiaId}-column-list`}>
          {currentColumns.map((column, index) => (
            <DataListItem key={column.key}>
              {renderDataListItem(column, index)}
            </DataListItem>
          ))}
        </DataList>
      )}
      <ActionList style={{ paddingBlockStart: 'var(--pf-t--global--spacer--md)' }}>
        <ActionListGroup>
          <ActionListItem>
            <Button key="save" variant={ButtonVariant.primary} onClick={handleSave} ouiaId={`${ouiaId}-save-button`}>
              {saveLabel}
            </Button>
          </ActionListItem>
          <ActionListItem>
            <Button key="cancel" variant={ButtonVariant.link} onClick={onCancel} ouiaId={`${ouiaId}-cancel-button`}>
              {cancelLabel}
            </Button>
          </ActionListItem>
        </ActionListGroup>
      </ActionList>
    </>
  );
}

export default ListManager;
