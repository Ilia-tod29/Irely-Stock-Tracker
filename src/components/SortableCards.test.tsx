import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import SortableCards, { SortableCard } from './SortableCards';

const ids = ['камион', 'влакче'];

const renderCards = (selectedIds: string[] = []) => {
  const props = {
    onMove: jest.fn(),
    onHold: jest.fn(),
    onHoldRelease: jest.fn(),
    onCardClick: jest.fn(),
    onButtonClick: jest.fn(),
  };
  render(
    <SortableCards
      ids={ids}
      selectedIds={new Set(selectedIds)}
      disabled={false}
      onMove={props.onMove}
      onHold={props.onHold}
      onHoldRelease={props.onHoldRelease}
      renderOverlay={id => <div>Влачене на {id}</div>}>
      {ids.map(id => (
        <SortableCard key={id} id={id}>
          <div data-testid={id} onClick={() => props.onCardClick(id)}>
            <button onClick={props.onButtonClick}>Продай {id}</button>
          </div>
        </SortableCard>
      ))}
    </SortableCards>
  );
  return props;
};

const touch = { touches: [{ clientX: 100, clientY: 100 }] };

const hold = (element: Element, ms: number) => {
  fireEvent.touchStart(element, touch);
  act(() => { jest.advanceTimersByTime(ms); });
};

describe('SortableCards', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('picks a card up after a long press and lets it go without moving it', () => {
    const props = renderCards();

    hold(screen.getByTestId('камион'), 500);
    expect(props.onHold).toHaveBeenCalledWith('камион');
    expect(screen.getByText('Влачене на камион')).toBeInTheDocument();

    fireEvent.touchEnd(screen.getByTestId('камион'));
    expect(props.onHoldRelease).toHaveBeenCalledWith('камион');
    expect(props.onMove).not.toHaveBeenCalled();
  });

  it('does not tap the card when the finger lifts after a long press, but lets the next click through', () => {
    const props = renderCards();

    hold(screen.getByTestId('камион'), 500);
    fireEvent.touchEnd(screen.getByTestId('камион'));
    act(() => { jest.advanceTimersByTime(100); });
    fireEvent.click(screen.getByTestId('камион'));
    expect(props.onCardClick).not.toHaveBeenCalled();

    hold(screen.getByTestId('камион'), 500);
    fireEvent.touchEnd(screen.getByTestId('камион'));
    act(() => { jest.advanceTimersByTime(600); });
    fireEvent.click(screen.getByTestId('камион'));
    expect(props.onCardClick).toHaveBeenCalledWith('камион');

    fireEvent.touchStart(screen.getByTestId('влакче'), touch);
    fireEvent.touchEnd(screen.getByTestId('влакче'));
    fireEvent.click(screen.getByTestId('влакче'));
    expect(props.onCardClick).toHaveBeenCalledWith('влакче');
  });

  it('does nothing on a short tap', () => {
    const props = renderCards();

    hold(screen.getByTestId('камион'), 200);
    fireEvent.touchEnd(screen.getByTestId('камион'));
    act(() => { jest.advanceTimersByTime(500); });
    expect(props.onHold).not.toHaveBeenCalled();
    expect(props.onHoldRelease).not.toHaveBeenCalled();
  });

  it('lets the page scroll when the finger moves before the long press ends', () => {
    const props = renderCards();

    fireEvent.touchStart(screen.getByTestId('камион'), touch);
    fireEvent.touchMove(screen.getByTestId('камион'), { touches: [{ clientX: 100, clientY: 140 }] });
    act(() => { jest.advanceTimersByTime(500); });
    expect(props.onHold).not.toHaveBeenCalled();
  });

  it('never picks a card up from its buttons', () => {
    const props = renderCards();

    hold(screen.getByRole('button', { name: 'Продай камион' }), 500);
    expect(props.onHold).not.toHaveBeenCalled();
  });

  describe('with a mouse', () => {
    const drag = (element: Element) => {
      fireEvent.mouseDown(element, { button: 0, clientX: 100, clientY: 100 });
      // The first move starts the drag; the next one gathers the other selected cards.
      fireEvent.mouseMove(document, { clientX: 110, clientY: 100 });
      fireEvent.mouseMove(document, { clientX: 130, clientY: 100 });
    };

    afterEach(() => { fireEvent.mouseUp(document); });

    it('drags a selected card', () => {
      renderCards(['влакче']);
      drag(screen.getByTestId('влакче'));
      expect(screen.getByText('Влачене на влакче')).toBeInTheDocument();
    });

    it('does not drag a card that is not selected', () => {
      renderCards(['влакче']);
      drag(screen.getByTestId('камион'));
      expect(screen.queryByText(/Влачене/)).not.toBeInTheDocument();
    });

    it('shows how many cards the dragged one brings along', () => {
      renderCards(['камион', 'влакче']);
      drag(screen.getByTestId('влакче'));
      expect(screen.getByText('2')).toBeInTheDocument();
    });
  });
});
