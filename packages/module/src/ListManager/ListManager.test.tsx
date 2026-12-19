import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import ListManager, { ListManagerItem } from './ListManager';

interface MockDraggableItem {
  id: string;
}

const mockDragDropSort: {
  items?: MockDraggableItem[];
  onDrop?: (event: unknown, newOrder: MockDraggableItem[]) => void;
} = {};

jest.mock('@patternfly/react-drag-drop', () => {
  const originalModule = jest.requireActual('@patternfly/react-drag-drop');
  return {
    ...originalModule,
    DragDropSort: ({ onDrop, items }) => {
      mockDragDropSort.items = items;
      mockDragDropSort.onDrop = onDrop;
      const handleDrop = () => {
        const reorderedItems = [ ...items ].reverse();
        onDrop({}, reorderedItems);
      };
      return <div onDrop={handleDrop}>{items.map(item => item.content)}</div>;
    },
  };
});

/** Simulates dropping the rendered items into the order given by `keys`. */
const dropInOrder = (keys: string[]) => {
  const items = mockDragDropSort.items ?? [];
  const newOrder = keys.map(key => {
    const item = items.find(candidate => candidate.id === key);
    if (!item) {
      throw new Error(`Draggable item with id ${key} is not rendered`);
    }
    return item;
  });
  act(() => mockDragDropSort.onDrop?.({}, newOrder));
};

const keysOf = (columns: ListManagerItem[]) => columns.map(column => column.key);

const renderedKeys = () =>
  screen.getAllByTestId(/^column-check-/).map(checkbox => checkbox.getAttribute('data-testid')?.replace('column-check-', ''));

const mockColumns = [
  { key: 'name', title: 'Name', isSelected: true, isShownByDefault: true },
  { key: 'status', title: 'Status', isSelected: true, isShownByDefault: true },
  { key: 'version', title: 'Version', isSelected: false, isShownByDefault: false },
];

const withSticky = (...stickyKeys: string[]) =>
  mockColumns.map(column => ({ ...column, isSticky: stickyKeys.includes(column.key) }));

describe('ListManager', () => {
  it('renders with initial columns', () => {
    render(<ListManager columns={mockColumns} />);
    expect(screen.getByTestId('column-check-name')).toBeChecked();
    expect(screen.getByTestId('column-check-status')).toBeChecked();
    expect(screen.getByTestId('column-check-version')).not.toBeChecked();
  });

  it('renders a cancel button', async () => {
    const onCancel = jest.fn();
    render(<ListManager columns={mockColumns} onCancel={onCancel} />);
    const cancelButton = screen.getByText('Cancel');
    expect(cancelButton).toBeInTheDocument();
    await userEvent.click(cancelButton);
    expect(onCancel).toHaveBeenCalled();
  });

  it('toggles a column', async () => {
    const onSelect = jest.fn();
    render(<ListManager columns={mockColumns} onSelect={onSelect} />);
    const nameCheckbox = screen.getByTestId('column-check-name');
    await userEvent.click(nameCheckbox);
    expect(nameCheckbox).not.toBeChecked();
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ key: 'name', isSelected: false }));
  });

  it('selects all columns', async () => {
    render(<ListManager columns={mockColumns} />);
    const menuToggle = screen.getByLabelText('Bulk select toggle');
    if (menuToggle) {
      await userEvent.click(menuToggle);
    }
    const selectAllButton = screen.getByText('Select all (3)');
    await userEvent.click(selectAllButton);
    expect(screen.getByTestId('column-check-name')).toBeChecked();
    expect(screen.getByTestId('column-check-status')).toBeChecked();
    expect(screen.getByTestId('column-check-version')).toBeChecked();
  });

  it('selects no columns', async () => {
    render(<ListManager columns={mockColumns} />);
    const menuToggle = screen.getByLabelText('Bulk select toggle');
    if (menuToggle) {
      await userEvent.click(menuToggle);
    }
    const selectNoneButton = screen.getByText('Select none (0)');
    await userEvent.click(selectNoneButton);
    expect(screen.getByTestId('column-check-name')).not.toBeChecked();
    expect(screen.getByTestId('column-check-status')).not.toBeChecked();
    expect(screen.getByTestId('column-check-version')).not.toBeChecked();
  });

  it('saves changes', async () => {
    const onSave = jest.fn();
    render(<ListManager columns={mockColumns} onSave={onSave} />);
    const saveButton = screen.getByText('Save');
    await userEvent.click(saveButton);
    expect(onSave).toHaveBeenCalledWith(expect.any(Array));
  });

  describe('enableDragDrop prop', () => {
    it('places checkboxes in DataListControl so they share spacing with the drag handle', () => {
      render(<ListManager columns={mockColumns} />);
      const checkbox = screen.getByTestId('column-check-name');
      expect(checkbox.closest('.pf-v6-c-data-list__item-control')).toBeInTheDocument();
      expect(checkbox.closest('.pf-v6-c-data-list__item-row')).not.toBeInTheDocument();
    });

    it('keeps non-draggable rows in DataListItemRow', () => {
      render(<ListManager columns={mockColumns} enableDragDrop={false} />);
      const checkbox = screen.getByTestId('column-check-name');
      expect(checkbox.closest('.pf-v6-c-data-list__item-row')).toBeInTheDocument();
    });

    it('should sync columns when props change', async () => {
      const { rerender } = render(<ListManager columns={mockColumns} enableDragDrop={false} />);

      // Initial state
      expect(screen.getByTestId('column-check-name')).toBeChecked();
      expect(screen.getByTestId('column-check-version')).not.toBeChecked();

      // Update columns
      const updatedColumns = [
        { key: 'name', title: 'Name', isSelected: false, isShownByDefault: true },
        { key: 'status', title: 'Status', isSelected: true, isShownByDefault: true },
        { key: 'version', title: 'Version', isSelected: true, isShownByDefault: false },
      ];

      rerender(<ListManager columns={updatedColumns} enableDragDrop={false} />);

      // State should sync with new props
      expect(screen.getByTestId('column-check-name')).not.toBeChecked();
      expect(screen.getByTestId('column-check-version')).toBeChecked();
    });
  });

  describe('reordering', () => {
    it('applies the dropped order when no column is sticky', () => {
      const onOrderChange = jest.fn();
      render(<ListManager columns={mockColumns} onOrderChange={onOrderChange} />);

      dropInOrder([ 'version', 'name', 'status' ]);

      expect(keysOf(onOrderChange.mock.calls[0][0])).toEqual([ 'version', 'name', 'status' ]);
      expect(renderedKeys()).toEqual([ 'version', 'name', 'status' ]);
    });

    it('keeps a leading sticky column at its position', () => {
      const onOrderChange = jest.fn();
      render(<ListManager columns={withSticky('name')} onOrderChange={onOrderChange} />);

      dropInOrder([ 'version', 'status', 'name' ]);

      expect(keysOf(onOrderChange.mock.calls[0][0])).toEqual([ 'name', 'version', 'status' ]);
      expect(renderedKeys()).toEqual([ 'name', 'version', 'status' ]);
    });

    it('keeps a sticky column in the middle of the list at its position', () => {
      const onOrderChange = jest.fn();
      render(<ListManager columns={withSticky('status')} onOrderChange={onOrderChange} />);

      dropInOrder([ 'version', 'name', 'status' ]);

      expect(keysOf(onOrderChange.mock.calls[0][0])).toEqual([ 'version', 'status', 'name' ]);
      expect(renderedKeys()).toEqual([ 'version', 'status', 'name' ]);
    });

    it('keeps the order unchanged when every column is sticky', () => {
      const onOrderChange = jest.fn();
      render(<ListManager columns={withSticky('name', 'status', 'version')} onOrderChange={onOrderChange} />);

      dropInOrder([ 'version', 'status', 'name' ]);

      expect(keysOf(onOrderChange.mock.calls[0][0])).toEqual([ 'name', 'status', 'version' ]);
      expect(renderedKeys()).toEqual([ 'name', 'status', 'version' ]);
    });

    it('keeps the order unchanged when a drag ends where it started', () => {
      const onOrderChange = jest.fn();
      render(<ListManager columns={withSticky('status')} onOrderChange={onOrderChange} />);

      dropInOrder([ 'name', 'status', 'version' ]);

      expect(keysOf(onOrderChange.mock.calls[0][0])).toEqual([ 'name', 'status', 'version' ]);
      expect(renderedKeys()).toEqual([ 'name', 'status', 'version' ]);
    });

    it('preserves the selection state of reordered columns', () => {
      render(<ListManager columns={withSticky('name')} />);

      dropInOrder([ 'version', 'status', 'name' ]);

      expect(screen.getByTestId('column-check-name')).toBeChecked();
      expect(screen.getByTestId('column-check-status')).toBeChecked();
      expect(screen.getByTestId('column-check-version')).not.toBeChecked();
    });
  });
});
