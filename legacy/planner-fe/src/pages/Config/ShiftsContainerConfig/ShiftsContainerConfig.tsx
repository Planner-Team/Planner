import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Modal, Empty, notification } from 'antd';
import { observer } from 'mobx-react';
import {
  DndContext,
  closestCenter,
  DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
} from '@dnd-kit/sortable';
import { useAppState } from '../../../state/appState';
import { Shift } from '../../../utils/types';
import ShiftCard from '../ShiftCard/ShiftCard';
import ShiftContainerRenderCards from './ShiftContainerRenderCards';
import styles from './ShiftsContainerConfig.module.css';

export type ShiftSubType = 'regular' | 'nonRecurring' | 'department';

interface ShiftsContainerConfigProps {
  shifts: Shift[];
  type: 'shiftConstant' | 'absence' | 'shift' | 'chore' | 'DepartmentShift';
  activeShiftTypeTab: ShiftSubType;
  onActiveShiftTypeTabChange: (tab: ShiftSubType) => void;
  isAddingNew: boolean;
  onAddNew: () => void;
  onCancelNew: () => void;
  showArchive: boolean;
  onOpenArchive: () => void;
  onCloseArchive: () => void;
}

const ShiftsContainerConfig = observer(
  ({
    shifts,
    type,
    activeShiftTypeTab,
    isAddingNew,
    onAddNew,
    onCancelNew,
    showArchive,
    onOpenArchive,
    onCloseArchive,
  }: ShiftsContainerConfigProps) => {
    const appState = useAppState();
    const [localShifts, setLocalShifts] = useState<Shift[]>(shifts);
    const newShiftRef = useRef<HTMLDivElement>(null);

    const isDragEnabled = type === 'shift' && activeShiftTypeTab === 'regular';

    const sensors = useSensors(
      useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
      useSensor(KeyboardSensor, {
        coordinateGetter: sortableKeyboardCoordinates,
      }),
    );

    useEffect(() => {
      setLocalShifts(shifts);
    }, [shifts]);

    useEffect(() => {
      if (isAddingNew) {
        const timeout = setTimeout(() => {
          newShiftRef.current?.scrollIntoView({
            behavior: 'smooth',
            block: 'center',
          });
        }, 50);
        return () => clearTimeout(timeout);
      }
    }, [isAddingNew]);

    const getShiftTypeTabFilter = useCallback(
      (subType: ShiftSubType, shift: Shift): boolean => {
        switch (subType) {
          case 'regular':
            return !shift.nonRecurring && !shift.isDepartment;
          case 'nonRecurring':
            return shift.nonRecurring && !shift.isDepartment;
          case 'department':
            return shift.isDepartment;
        }
      },
      [],
    );

    const filteredShifts = useMemo((): Shift[] => {
      if (type !== 'shift') {
        return localShifts
          .filter((s) => !s.archives)
          .sort(
            (a, b) =>
              (a.prioritization ?? Infinity) - (b.prioritization ?? Infinity),
          );
      }
      return localShifts
        .filter(
          (s) => !s.archives && getShiftTypeTabFilter(activeShiftTypeTab, s),
        )
        .sort(
          (a, b) =>
            (a.prioritization ?? Infinity) - (b.prioritization ?? Infinity),
        );
    }, [localShifts, type, activeShiftTypeTab, getShiftTypeTabFilter]);

    const archivedShifts = useMemo(() => {
      return localShifts
        .filter(
          (s) => s.archives && getShiftTypeTabFilter(activeShiftTypeTab, s),
        )
        .sort((a, b) => {
          const dateA = a.updatedAt ? new Date(a.updatedAt).getTime() : 0;
          const dateB = b.updatedAt ? new Date(b.updatedAt).getTime() : 0;
          return dateB - dateA;
        });
    }, [localShifts, activeShiftTypeTab, getShiftTypeTabFilter]);

    const shiftIds = useMemo(
      () => filteredShifts.map((s) => s._id?.toString() || ''),
      [filteredShifts],
    );

    const mapType = useCallback(
      (
        t: 'shiftConstant' | 'shift' | 'absence' | 'chore' | 'DepartmentShift',
      ): 'shift' | 'absence' | 'chore' => {
        switch (t) {
          case 'shiftConstant':
          case 'DepartmentShift':
            return 'shift';
          case 'shift':
          case 'absence':
          case 'chore':
            return t;
        }
      },
      [],
    );

    const handleShiftChange = useCallback(
      (shiftId: string, field: keyof Shift, value: unknown) => {
        setLocalShifts((prev) =>
          prev.map((s) =>
            s._id?.toString() === shiftId ? { ...s, [field]: value } : s,
          ),
        );
      },
      [],
    );

    const handleShiftChangeByIndex = useCallback(
      (index: number, field: keyof Shift, value: unknown) => {
        const shiftId = filteredShifts[index]?._id?.toString();
        if (shiftId) {
          handleShiftChange(shiftId, field, value);
        }
      },
      [filteredShifts, handleShiftChange],
    );

    const addShift = useCallback(
      async (newShift: Shift) => {
        const shiftToSave = {
          ...newShift,
          nonRecurring: activeShiftTypeTab === 'nonRecurring',
          isDepartment: activeShiftTypeTab === 'department',
        };
        if (
          shiftToSave.title &&
          (shiftToSave.startTime ||
            shiftToSave.endTime ||
            shiftToSave.isFullDay)
        ) {
          await appState.fetchCreateShift(shiftToSave);
          onCancelNew();
        }
      },
      [appState, activeShiftTypeTab, onCancelNew],
    );

    const updateShift = useCallback(
      async (shift: Shift) => {
        if (shift._id) {
          await appState.fetchUpdateShift(shift, shift._id.toString(), false);
        }
      },
      [appState],
    );

    const handleDelete = useCallback(
      async (shiftId: string | undefined) => {
        if (shiftId) {
          await appState.fetchDeleteShift(shiftId.toString());
        }
      },
      [appState],
    );

    const handleSave = useCallback(
      (shift: Shift) => {
        shift._id ? updateShift(shift) : addShift(shift);
      },
      [updateShift, addShift],
    );

    const updateShiftArchives = useCallback(
      async (shift: Shift | undefined, archives: boolean): Promise<void> => {
        if (!shift?._id) return;
        try {
          if (!archives) {
            const activeShifts = localShifts.filter(
              (s) =>
                !s.archives && getShiftTypeTabFilter(activeShiftTypeTab, s),
            );
            const maxPrio = activeShifts.reduce(
              (max, s) => Math.max(max, s.prioritization ?? 0),
              0,
            );
            const shiftToUpdate = {
              ...shift,
              archives: false,
              prioritization: maxPrio + 1,
            };
            await appState.fetchUpdateShift(
              shiftToUpdate,
              shift._id.toString(),
              archives,
            );
            notification.success({ message: 'שוחזר', placement: 'topRight' });
            return;
          }
          await appState.fetchUpdateShift(
            { ...shift, archives },
            shift._id.toString(),
            archives,
          );
          notification.success({
            message: 'הועבר לארכיון',
            placement: 'topRight',
          });
        } catch (error: unknown) {
          console.error('Error updating shift archives:', error);
          const err = error as { response?: { status?: number } };
          if (err?.response?.status === 403) {
            notification.error({
              message: 'אין לך הרשאה לבצע פעולה זו',
              placement: 'topRight',
            });
          } else {
            notification.error({
              message: 'אירעה שגיאה בעדכון השורה',
              placement: 'topRight',
            });
          }
        }
      },
      [appState, localShifts, activeShiftTypeTab, getShiftTypeTabFilter],
    );

    const handleDragEnd = useCallback(
      (event: DragEndEvent) => {
        if (!isDragEnabled) return;

        const { active, over } = event;
        if (!over || active.id === over.id) return;
        if (filteredShifts.length < 2) return;

        const draggedShiftId = active.id.toString();
        const targetShiftId = over.id.toString();
        const oldIndex = filteredShifts.findIndex(
          (s) => s._id?.toString() === draggedShiftId,
        );
        const newIndex = filteredShifts.findIndex(
          (s) => s._id?.toString() === targetShiftId,
        );
        if (oldIndex === -1 || newIndex === -1) return;

        const reorderedShifts = arrayMove(filteredShifts, oldIndex, newIndex);
        const updatedShifts = reorderedShifts.map((shift, i) => ({
          ...shift,
          prioritization: i + 1,
        }));

        setLocalShifts((prev) =>
          prev.map((shift) => {
            const isInCurrentshiftTypeTab =
              getShiftTypeTabFilter(activeShiftTypeTab, shift) &&
              !shift.archives;
            if (isInCurrentshiftTypeTab) {
              return updatedShifts.find((s) => s._id === shift._id) || shift;
            }
            return shift;
          }),
        );

        const savePromises = updatedShifts
          .map((shift, idx) => {
            const originalShift = filteredShifts.find(
              (s) => s._id === shift._id,
            );
            const oldPriority = originalShift?.prioritization ?? 0;
            const expectedPriority = idx + 1;
            if (shift._id && oldPriority !== expectedPriority) {
              return appState.fetchUpdateShift(
                { ...shift, prioritization: expectedPriority },
                shift._id.toString(),
                false,
              );
            }
            return null;
          })
          .filter(Boolean);

        Promise.all(savePromises)
          .then(() => notification.success({ message: 'הסדר עודכן בהצלחה' }))
          .catch((error) => {
            notification.error({ message: 'שגיאה בעדכון הסדר' });
            console.error('Error updating shift order:', error);
          });
      },
      [
        appState,
        filteredShifts,
        getShiftTypeTabFilter,
        activeShiftTypeTab,
        isDragEnabled,
      ],
    );

    const getNewShiftData = useCallback(
      (): Shift => ({
        title: '',
        color: '#26bfbf',
        type: mapType(type),
        startTime: '',
        endTime: '',
        isFullDay: false,
        daysOfWeek: [],
        notes: '',
        team: type === 'DepartmentShift' ? [] : [appState.activeTeamId!],
        isActive: true,
        archives: false,
        prioritization: isDragEnabled ? filteredShifts.length + 1 : undefined,
        nonRecurring: activeShiftTypeTab === 'nonRecurring',
        isDepartment: activeShiftTypeTab === 'department',
        isOperational: false,
        scaleValue: 1,
        staffing: 0,
      }),
      [
        type,
        appState.activeTeamId,
        isDragEnabled,
        filteredShifts.length,
        activeShiftTypeTab,
        mapType,
      ],
    );

    const currentTabLabel =
      activeShiftTypeTab === 'regular'
        ? 'קבועות'
        : activeShiftTypeTab === 'nonRecurring'
        ? 'אופציונליות'
        : 'מחלקה';

    return (
      <div className={styles.outerContainer}>
        <div className={styles.container}>
          <div className={styles.cardsArea} data-tour="config-cards-area">
            {isDragEnabled ? (
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleDragEnd}
              >
                <SortableContext
                  items={shiftIds}
                  strategy={rectSortingStrategy}
                >
                  <ShiftContainerRenderCards
                    shifts={filteredShifts}
                    type={type}
                    activeShiftTypeTab={activeShiftTypeTab}
                    isDragEnabled={isDragEnabled}
                    onShiftChange={handleShiftChangeByIndex}
                    onSave={handleSave}
                    onDelete={handleDelete}
                    onCancelNewShift={onCancelNew}
                    updateShiftArchives={updateShiftArchives}
                    getNewShiftData={getNewShiftData}
                    isAddingNew={isAddingNew}
                    newShiftRef={newShiftRef}
                  />
                </SortableContext>
              </DndContext>
            ) : (
              <ShiftContainerRenderCards
                shifts={filteredShifts}
                type={type}
                activeShiftTypeTab={activeShiftTypeTab}
                isDragEnabled={isDragEnabled}
                onShiftChange={handleShiftChangeByIndex}
                onSave={handleSave}
                onDelete={handleDelete}
                onCancelNewShift={onCancelNew}
                updateShiftArchives={updateShiftArchives}
                getNewShiftData={getNewShiftData}
                isAddingNew={isAddingNew}
                newShiftRef={newShiftRef}
              />
            )}
          </div>

          <Modal
            open={showArchive}
            onCancel={onCloseArchive}
            width="40%"
            footer={[]}
            classNames={{ content: styles['archive_modal_body'] }}
          >
            <div className={styles.archiveModal}>
              <h2>
                ארכיון - {currentTabLabel} ({archivedShifts.length})
              </h2>
              {archivedShifts.map((shift, index) => (
                <ShiftCard
                  key={shift._id?.toString()}
                  shift={shift}
                  index={index}
                  type={type}
                  activeShiftTypeTab={activeShiftTypeTab}
                  onShiftChange={handleShiftChangeByIndex}
                  onSave={handleSave}
                  onDelete={handleDelete}
                  onCancelNewShift={() => {}}
                  updateShiftArchives={updateShiftArchives}
                />
              ))}
              {archivedShifts.length === 0 && (
                <Empty description="אין שורות בארכיון" />
              )}
            </div>
          </Modal>
        </div>
      </div>
    );
  },
);

export default ShiftsContainerConfig;