import { DragDropContext, Draggable, Droppable, type DropResult } from "@hello-pangea/dnd";
import { GripVertical, Plus, X } from "@/components/ui/icons";

import { Button } from "@/components/ui/button";
import { clashWith, SLOTS, totals, type BoardFood, type DayMeals, type Slot } from "@/lib/mealBoard";
import { cn } from "@/lib/utils";

const nutrition = (food: BoardFood) =>
  Number(food.Calories) > 0
    ? `${Math.round(Number(food.Calories))} kcal, ${Math.round(Number(food.Protein) || 0)} g protein`
    : "No nutrition on file";

export interface DayMenuProps {
  menu: DayMeals;
  /** Things this person can't have; a food naming one is marked. */
  avoid: string[];
  onAdd: (slot: Slot) => void;
  onRemove: (slot: Slot, index: number) => void;
  onMove: (from: { slot: Slot; index: number }, to: { slot: Slot; index: number }) => void;
}

/** One day's four meals. Foods drag between them, by pointer, touch or keyboard. */
export function DayMenu({ menu, avoid, onAdd, onRemove, onMove }: DayMenuProps) {
  const drop = ({ source, destination }: DropResult) => {
    if (!destination) return;
    if (source.droppableId === destination.droppableId && source.index === destination.index) return;
    onMove(
      { slot: source.droppableId as Slot, index: source.index },
      { slot: destination.droppableId as Slot, index: destination.index },
    );
  };
  return (
    <DragDropContext onDragEnd={drop}>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {SLOTS.map((slot) => (
          <section key={slot} aria-label={slot} className="flex min-w-0 flex-col rounded-2xl bg-secondary/60 p-2">
            <h3 className="flex items-baseline justify-between gap-3 px-2 pb-1 pt-1.5 text-subhead font-bold">
              {slot}
              {menu[slot].length > 0 && (
                <span className="text-footnote font-medium tabular-nums text-foreground-secondary">{totals(menu[slot]).calories} kcal</span>
              )}
            </h3>
            <Droppable droppableId={slot}>
              {(zone, { isDraggingOver }) => (
                <ul
                  ref={zone.innerRef}
                  {...zone.droppableProps}
                  className={cn("min-h-12 flex-1 rounded-xl transition-colors", isDraggingOver && "bg-tile-rose")}
                >
                  {menu[slot].map((food, index) => {
                    const clash = clashWith(food.Food_Item, avoid);
                    const id = `${slot}-${index}-${food.Food_Item}`;
                    return (
                      <Draggable key={id} draggableId={id} index={index}>
                        {(item, { isDragging }) => (
                          <li ref={item.innerRef} {...item.draggableProps} className="pt-1.5">
                            <div className={cn("flex items-center gap-1 rounded-xl bg-card p-1", isDragging && "shadow-lg")}>
                              <span
                                {...item.dragHandleProps}
                                aria-label={`Move ${food.Food_Item}`}
                                className="flex h-10 w-7 shrink-0 cursor-grab items-center justify-center rounded-lg text-foreground-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                              >
                                <GripVertical className="h-4 w-4" />
                              </span>
                              <div className="min-w-0 flex-1 py-1">
                                <p className="break-words text-footnote font-semibold leading-snug">{food.Food_Item}</p>
                                <p className="text-caption1 tabular-nums text-foreground-secondary">{nutrition(food)}</p>
                                {clash && (
                                  <p className="mt-1 w-fit rounded-full bg-tile-marigold px-2 py-0.5 text-caption1 font-semibold">Contains {clash}</p>
                                )}
                              </div>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="shrink-0 text-foreground-secondary"
                                onClick={() => onRemove(slot, index)}
                                aria-label={`Remove ${food.Food_Item} from ${slot.toLowerCase()}`}
                              >
                                <X />
                              </Button>
                            </div>
                          </li>
                        )}
                      </Draggable>
                    );
                  })}
                  {zone.placeholder}
                </ul>
              )}
            </Droppable>
            <Button variant="ghost" className="mt-1 w-full justify-start px-2.5" onClick={() => onAdd(slot)} aria-label={`Add food to ${slot.toLowerCase()}`}>
              <Plus />
              Add food
            </Button>
          </section>
        ))}
      </div>
    </DragDropContext>
  );
}
