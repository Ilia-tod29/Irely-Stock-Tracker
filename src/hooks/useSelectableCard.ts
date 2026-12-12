import React, { useRef } from 'react';

export const LONG_PRESS_MS = 500;
export const MOVE_TOLERANCE_PX = 10;
const INTERACTIVE_SELECTOR = 'button, a, input, textarea, [role="button"]';

// Events from the card's modals (edit/load forms) bubble to the card through React portals,
// so only react to events on the card itself, and never to taps on its buttons or checkbox.
export const isPlainCardTarget = (event: React.SyntheticEvent) => {
  const target = event.target as Element;
  return event.currentTarget.contains(target) && !target.closest(INTERACTIVE_SELECTOR);
};

/**
 * Selection gestures for a card, returned as props to spread on it:
 * - touch: a long press toggles the card (with a mouse, the checkbox shows on hover instead);
 * - while anything is selected, a tap or click on the card toggles it.
 * Pass longPress: false when something else handles the long press, as the sortable cards on Home do.
 */
const useSelectableCard = (enabled: boolean, isSelectionActive: boolean, onToggle: () => void, { longPress = true } = {}) => {
  const timer = useRef<number>();
  const startPoint = useRef({ x: 0, y: 0 });
  const longPressFired = useRef(false);

  if (!enabled) {
    return {};
  }

  const onClick = (event: React.MouseEvent) => {
    if (isSelectionActive && isPlainCardTarget(event)) {
      onToggle();
    }
  };

  if (!longPress) {
    return { onClick };
  }

  const cancelTimer = () => {
    window.clearTimeout(timer.current);
    timer.current = undefined;
  };

  const fireLongPress = () => {
    cancelTimer();
    longPressFired.current = true;
    navigator.vibrate?.(30);
    onToggle();
  };

  return {
    onTouchStart: (event: React.TouchEvent) => {
      longPressFired.current = false;
      if (event.touches.length !== 1 || !isPlainCardTarget(event)) {
        return;
      }
      startPoint.current = { x: event.touches[0].clientX, y: event.touches[0].clientY };
      timer.current = window.setTimeout(fireLongPress, LONG_PRESS_MS);
    },
    onTouchMove: (event: React.TouchEvent) => {
      const touch = event.touches[0];
      const distance = Math.hypot(touch.clientX - startPoint.current.x, touch.clientY - startPoint.current.y);
      if (timer.current && distance > MOVE_TOLERANCE_PX) {
        cancelTimer();
      }
    },
    onTouchEnd: cancelTimer,
    onTouchCancel: cancelTimer,
    // Android opens its own long-press menu ("save image" etc.); treat it as our long press instead.
    onContextMenu: (event: React.MouseEvent) => {
      if (timer.current) {
        event.preventDefault();
        fireLongPress();
      } else if (longPressFired.current) {
        event.preventDefault();
      }
    },
    // The finger lifting after a long press must not also tap whatever is now under it.
    onClickCapture: (event: React.MouseEvent) => {
      if (longPressFired.current) {
        longPressFired.current = false;
        event.preventDefault();
        event.stopPropagation();
      }
    },
    onClick,
  };
};

export default useSelectableCard;
