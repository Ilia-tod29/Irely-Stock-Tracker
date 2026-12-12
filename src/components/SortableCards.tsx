import React, { createContext, useContext, useLayoutEffect, useRef, useState } from 'react';
import {
    DndContext,
    DragEndEvent,
    DragMoveEvent,
    DragOverlay,
    DragStartEvent,
    DraggableNode,
    DropAnimation,
    MouseSensor,
    TouchSensor,
    closestCenter,
    defaultDropAnimationSideEffects,
    useSensor,
    useSensors,
} from '@dnd-kit/core';
import { AnimateLayoutChanges, SortableContext, defaultAnimateLayoutChanges, rectSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Box, SxProps, Theme } from '@mui/material';
import { keyframes } from '@emotion/react';
import { SortableCardProps, SortableCardsProps } from '../utils/interfaces';
import { isPlainCardTarget, LONG_PRESS_MS, MOVE_TOLERANCE_PX } from '../hooks/useSelectableCard';

// With a mouse a drag starts once the pointer moves this far, so a click still clicks.
const MOUSE_DRAG_DISTANCE_PX = 8;
// A click this soon after a finger lifts from a hold is the finger's own tap, not a new click.
const LATE_CLICK_MS = 500;
// As long as dnd-kit's drop animation, so the cards settle together with the dropped one.
const SETTLE_MS = 250;
const DROPPING_CLASS = 'sortable-card-dropping';
// The outline color of a selected card.
const SELECTED_COLOR = '#41513B';
// The margin ItemCard keeps around itself.
const CARD_MARGIN_PX = 24;

// Drags start only on the card itself: its buttons and checkbox keep working,
// and events from its dialogs, which reach the card through React portals, never start one.
// With a mouse only a selected card can be dragged.
class CardMouseSensor extends MouseSensor {
    static activators = [{
        eventName: 'onMouseDown' as const,
        handler: (event: React.MouseEvent, _options?: unknown, context?: { active: DraggableNode }) =>
            event.button === 0 && isPlainCardTarget(event) && context?.active.data.current?.isSelected === true,
    }];
}

class CardTouchSensor extends TouchSensor {
    static activators = [{
        eventName: 'onTouchStart' as const,
        handler: (event: React.TouchEvent) => event.touches.length === 1 && isPlainCardTarget(event),
    }];
}

// While a card is dragged, dnd-kit animates the cards closing the gaps the gathered cards leave.
// After the drop SortableCards animates the cards itself, from where they were last shown.
const animateLayoutChanges: AnimateLayoutChanges = args => args.isSorting && defaultAnimateLayoutChanges(args);

const lift = keyframes`
    from { transform: none; }
`;

// The card being dragged floats a little larger, and settles back to size as it drops into place.
// It ignores the pointer, so the card's own hover effect stays off while it moves.
const liftedCardSx: SxProps<Theme> = {
    position: 'relative',
    display: 'flex',
    flex: 1,
    pointerEvents: 'none',
    transform: 'scale(1.04)',
    animation: `${lift} 150ms ease-out`,
    transition: `transform ${SETTLE_MS}ms ease`,
    '& > .MuiCard-root': { position: 'relative', boxShadow: 12 },
    [`.${DROPPING_CLASS} &`]: { transform: 'none' },
};

// Card edges peeking out behind the dragged card when it carries others.
const stackedCardSx = (depth: number): SxProps<Theme> => ({
    position: 'absolute',
    inset: CARD_MARGIN_PX,
    transform: `translate(${depth * 6}px, ${depth * 6}px)`,
    bgcolor: 'background.paper',
    borderRadius: 1,
    boxShadow: 3,
});

const countBadgeSx: SxProps<Theme> = {
    position: 'absolute',
    top: CARD_MARGIN_PX - 14,
    right: CARD_MARGIN_PX - 14,
    minWidth: 32,
    height: 32,
    px: 1,
    borderRadius: 16,
    bgcolor: SELECTED_COLOR,
    color: 'white',
    typography: 'body1',
    fontWeight: 'bold',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: 4,
};

const dropAnimation: DropAnimation = {
    duration: SETTLE_MS,
    sideEffects: defaultDropAnimationSideEffects({
        styles: { active: { opacity: '0' } },
        className: { dragOverlay: DROPPING_CLASS },
    }),
};

interface CardPosition {
    left: number,
    top: number,
}

// Where everything was on the page at the moment a drag ended.
interface DropSnapshot {
    activeId: string,
    groupIds: string[],
    cards: Map<string, CardPosition>,
    // The dragged card, where the gathered cards spread out from.
    dragged: CardPosition | null,
}

const positionOnPage = (element: Element): CardPosition => {
    const rect = element.getBoundingClientRect();
    return { left: rect.left + window.scrollX, top: rect.top + window.scrollY };
};

const SortableCardsContext = createContext({ selectedIds: new Set<string>(), groupIds: [] as string[] });

/**
 * Cards the user can put in a different order by dragging them.
 * - Mouse: press on a selected card and move.
 * - Touch: hold any card until the phone vibrates, then move. Holding calls onHold;
 *   letting go without moving calls onHoldRelease instead of moving the card.
 * A selected card brings the other selected cards along: once it moves they gather into it,
 * and where it is dropped they all land together.
 * Each child must be a SortableCard, in the same order as ids.
 */
const SortableCards: React.FC<SortableCardsProps> = ({ ids, selectedIds, disabled, onMove, onHold, onHoldRelease, renderOverlay, sx, children }) => {
    const [activeId, setActiveId] = useState<string | null>(null);
    // The other cards travelling with the dragged one, hidden from the grid while they do.
    const [groupIds, setGroupIds] = useState<string[]>([]);
    const isTouchDrag = useRef(false);
    const hasMoved = useRef(false);
    const suppressClicksUntil = useRef(0);
    const containerRef = useRef<HTMLDivElement>(null);
    const draggedCardRef = useRef<HTMLDivElement>(null);
    const dropSnapshot = useRef<DropSnapshot | null>(null);

    const sensors = useSensors(
        useSensor(CardMouseSensor, { activationConstraint: { distance: MOUSE_DRAG_DISTANCE_PX } }),
        useSensor(CardTouchSensor, { activationConstraint: { delay: LONG_PRESS_MS, tolerance: MOVE_TOLERANCE_PX } }),
    );

    const cardNodes = () => Array.from(containerRef.current?.querySelectorAll<HTMLElement>('[data-sortable-id]') ?? []);

    const handleDragStart = ({ active, activatorEvent }: DragStartEvent) => {
        const id = String(active.id);
        isTouchDrag.current = activatorEvent.type.startsWith('touch');
        hasMoved.current = false;
        setActiveId(id);
        if (isTouchDrag.current) {
            navigator.vibrate?.(30);
            onHold(id);
        }
    };

    // The group gathers on the first move, not on pick-up: on a phone, holding a card
    // and letting go only selects it, and the other cards should not jump meanwhile.
    const handleDragMove = ({ active, delta }: DragMoveEvent) => {
        if (hasMoved.current || Math.hypot(delta.x, delta.y) <= MOVE_TOLERANCE_PX) {
            return;
        }
        hasMoved.current = true;
        if (selectedIds.has(String(active.id))) {
            setGroupIds(ids.filter(id => id !== active.id && selectedIds.has(id)));
        }
    };

    const finishDrag = (id: string) => {
        dropSnapshot.current = {
            activeId: id,
            groupIds,
            cards: new Map(cardNodes().map((node): [string, CardPosition] => [node.dataset.sortableId!, positionOnPage(node)])),
            dragged: draggedCardRef.current && positionOnPage(draggedCardRef.current),
        };
        setActiveId(null);
        setGroupIds([]);
        // The finger lifting after a hold must not also tap whatever is under it.
        // dnd-kit swallows a click that comes right away; this catches one that comes later.
        // It lasts only a moment, so on a laptop with a touchscreen the next mouse click still works.
        if (isTouchDrag.current) {
            suppressClicksUntil.current = Date.now() + LATE_CLICK_MS;
        }
    };

    const handleDragEnd = ({ active, over }: DragEndEvent) => {
        const id = String(active.id);
        finishDrag(id);
        if (isTouchDrag.current && !hasMoved.current) {
            onHoldRelease(id);
        } else if (over) {
            onMove(id, String(over.id), groupIds);
        }
    };

    // After a drag every card glides from where it was shown to its new place,
    // and the gathered cards spread out from the dropped one. The dropped card itself
    // is brought in by dnd-kit's drop animation.
    useLayoutEffect(() => {
        const snapshot = dropSnapshot.current;
        if (!snapshot) {
            return;
        }
        dropSnapshot.current = null;
        cardNodes().forEach(node => {
            const id = node.dataset.sortableId!;
            const wasGathered = snapshot.groupIds.includes(id);
            const from = wasGathered ? snapshot.dragged : snapshot.cards.get(id);
            if (id === snapshot.activeId || !from) {
                return;
            }
            const to = positionOnPage(node);
            const dx = from.left - to.left;
            const dy = from.top - to.top;
            if (Math.abs(dx) < 1 && Math.abs(dy) < 1) {
                return;
            }
            // jsdom, used by the tests, has no animate.
            node.animate?.([
                { transform: `translate(${dx}px, ${dy}px)`, opacity: wasGathered ? 0 : 1 },
                { transform: 'none', opacity: 1 },
            ], { duration: SETTLE_MS, easing: 'ease' });
        });
    });

    return (
        <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragStart={handleDragStart}
            onDragMove={handleDragMove}
            onDragEnd={handleDragEnd}
            onDragCancel={({ active }) => finishDrag(String(active.id))}>
            <SortableContext items={ids.filter(id => !groupIds.includes(id))} strategy={rectSortingStrategy} disabled={disabled}>
                <SortableCardsContext.Provider value={{ selectedIds, groupIds }}>
                    <Box
                        ref={containerRef}
                        sx={sx}
                        onTouchStartCapture={() => { suppressClicksUntil.current = 0; }}
                        onClickCapture={(event) => {
                            if (Date.now() < suppressClicksUntil.current) {
                                suppressClicksUntil.current = 0;
                                event.preventDefault();
                                event.stopPropagation();
                            }
                        }}>
                        {children}
                        <DragOverlay dropAnimation={dropAnimation}>
                            {activeId && (
                                // dnd-kit measures this outer box to aim the drop, so the scaled box must sit inside it.
                                <Box ref={draggedCardRef} sx={{ display: 'flex', height: '100%', cursor: 'grabbing' }}>
                                    <Box sx={liftedCardSx}>
                                        {groupIds.length > 0 && <Box sx={stackedCardSx(2)} />}
                                        {groupIds.length > 0 && <Box sx={stackedCardSx(1)} />}
                                        {renderOverlay(activeId)}
                                        {groupIds.length > 0 && <Box sx={countBadgeSx}>{groupIds.length + 1}</Box>}
                                    </Box>
                                </Box>
                            )}
                        </DragOverlay>
                    </Box>
                </SortableCardsContext.Provider>
            </SortableContext>
        </DndContext>
    );
};

// The slot a card sits in. While its card is dragged, the slot stays behind, faded, to show where the card will land.
export const SortableCard: React.FC<SortableCardProps> = ({ id, children }) => {
    const { selectedIds, groupIds } = useContext(SortableCardsContext);
    const isSelected = selectedIds.has(id);
    const isGathered = groupIds.includes(id);
    const { setNodeRef, listeners, transform, transition, isDragging } = useSortable({
        id,
        data: { isSelected },
        // A gathered card is hidden, so it must not be a drop target either: dnd-kit would measure it
        // as an empty box in the top left corner. A plain `disabled: true` only stops dragging.
        disabled: isGathered ? { draggable: true, droppable: true } : undefined,
        animateLayoutChanges,
    });

    return (
        <Box
            ref={setNodeRef}
            {...listeners}
            data-sortable-id={id}
            sx={{
                // A flex box, so the card still stretches to the height of the tallest card in its row.
                display: 'flex',
                // With a mouse only selected cards can be dragged; the cursor says which.
                '@media (hover: hover)': { cursor: isSelected && listeners ? 'grab' : undefined },
            }}
            style={{
                display: isGathered ? 'none' : undefined,
                // Translate only: cards with longer names are taller, and scaling would squash them.
                transform: CSS.Translate.toString(transform),
                transition,
                opacity: isDragging ? 0.3 : undefined,
            }}>
            {children}
        </Box>
    );
};

export default SortableCards;
