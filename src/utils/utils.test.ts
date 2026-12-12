import { moveItems } from './utils';
import { Item } from './interfaces';

const item = (name: string, serialNumber: number): Item => ({
  id: name,
  name,
  image: '',
  availableSamples: 0,
  capacity: 0,
  warehouseCapacity: 0,
  price: 0,
  serialNumber,
});

const names = (items: Item[]) => items.map(item => item.name);
const serialNumbers = (items: Item[]) => items.map(item => item.serialNumber);

describe('moveItems', () => {
  // Gaps from archived items stay where they are.
  const items = [item('Камион', 1), item('Влакче', 2), item('Кукла', 4), item('Топка', 7), item('Пъзел', 8), item('Лодка', 9)];

  describe('one item', () => {
    it('moves an item back and gives it the number of the place it lands on', () => {
      const { items: moved, changed } = moveItems(items, 'Топка', 'Влакче');
      expect(names(moved)).toEqual(['Камион', 'Топка', 'Влакче', 'Кукла', 'Пъзел', 'Лодка']);
      expect(serialNumbers(moved)).toEqual([1, 2, 4, 7, 8, 9]);
      expect(changed).toEqual([item('Топка', 2), item('Влакче', 4), item('Кукла', 7)]);
    });

    it('moves an item forward', () => {
      const { items: moved, changed } = moveItems(items, 'Камион', 'Кукла');
      expect(names(moved)).toEqual(['Влакче', 'Кукла', 'Камион', 'Топка', 'Пъзел', 'Лодка']);
      expect(names(changed)).toEqual(['Влакче', 'Кукла', 'Камион']);
    });

    it('changes nothing when dropped on its own place', () => {
      const { items: moved, changed } = moveItems(items, 'Кукла', 'Кукла');
      expect(moved).toEqual(items);
      expect(changed).toEqual([]);
    });
  });

  describe('a group', () => {
    it('lines the group up where the dragged item lands, in the order it had', () => {
      // Влакче and Пъзел travel with Кукла, which is dropped on Камион's place.
      const { items: moved } = moveItems(items, 'Кукла', 'Камион', ['Влакче', 'Пъзел']);
      expect(names(moved)).toEqual(['Влакче', 'Кукла', 'Пъзел', 'Камион', 'Топка', 'Лодка']);
      expect(serialNumbers(moved)).toEqual([1, 2, 4, 7, 8, 9]);
    });

    it('counts the place it lands on without the items it brought along', () => {
      // Without Влакче and Пъзел the list is Камион, Кукла, Топка, Лодка: Кукла goes to Топка's place.
      const { items: moved } = moveItems(items, 'Кукла', 'Топка', ['Влакче', 'Пъзел']);
      expect(names(moved)).toEqual(['Камион', 'Топка', 'Влакче', 'Кукла', 'Пъзел', 'Лодка']);
    });

    it('moves to the end', () => {
      const { items: moved } = moveItems(items, 'Камион', 'Лодка', ['Кукла']);
      expect(names(moved)).toEqual(['Влакче', 'Топка', 'Пъзел', 'Лодка', 'Камион', 'Кукла']);
    });

    it('gathers the group next to the dragged item when it is dropped on its own place', () => {
      const { items: moved, changed } = moveItems(items, 'Топка', 'Топка', ['Камион', 'Лодка']);
      expect(names(moved)).toEqual(['Влакче', 'Кукла', 'Камион', 'Топка', 'Лодка', 'Пъзел']);
      // Топка stays on place 7.
      expect(names(changed)).toEqual(['Влакче', 'Кукла', 'Камион', 'Лодка', 'Пъзел']);
    });
  });

  it('keeps the items it does not touch as they are', () => {
    const { items: moved } = moveItems(items, 'Влакче', 'Кукла');
    expect(moved[0]).toBe(items[0]);
    expect(moved[3]).toBe(items[3]);
  });

  it('leaves the list it is given unchanged', () => {
    moveItems(items, 'Лодка', 'Камион', ['Влакче']);
    expect(names(items)).toEqual(['Камион', 'Влакче', 'Кукла', 'Топка', 'Пъзел', 'Лодка']);
    expect(serialNumbers(items)).toEqual([1, 2, 4, 7, 8, 9]);
  });

  it('changes nothing when the dragged item is no longer in the list', () => {
    expect(moveItems(items, 'Самолет', 'Камион')).toEqual({ items, changed: [] });
  });
});
