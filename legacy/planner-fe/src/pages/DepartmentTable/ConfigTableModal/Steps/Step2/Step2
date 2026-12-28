import { Button, Card, Input, Modal, Select, Tag, Tooltip } from 'antd';
import React, { FunctionComponent, useState, useEffect } from 'react';
import styles from './Step2.module.css';
import {
  IInterTeamTable,
  IInterTeamTablePopulate,
  PopulateShift,
} from '../../../../../utils/types';
import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  useSortable,
  horizontalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { CloseCircleFilled } from '@ant-design/icons';
import DepartmentTable from '../../../DepartmentTable';
import { group } from 'console';
import { DragDropContext } from 'react-beautiful-dnd';
import { useAppState } from '../../../../../state/appState';

const { Option } = Select;

interface Group {
  id: string;
  name: string;
  shifts: string[];
}

interface StepProps {
  setStep: React.Dispatch<React.SetStateAction<number>>;
  selectedTableShift: string[] | undefined;
  initialGroups: Group[];
  onChange: (newGroups: any) => void;
  onSave: (value: any) => void;
  tableShifts: PopulateShift[] | undefined;
  mode: string;
  table: IInterTeamTablePopulate | undefined;
  tableTeams: string[] | undefined;
}

const SortableGroupCard: React.FC<{
  group: Group;
  index: number;
  allShifts: PopulateShift[];
  onTitleChange: (index: number, title: string) => void;
  onShiftChange: (index: number, shifts: string[]) => void;
  onDelete: (index: number) => void;
}> = ({ group, index, allShifts, onTitleChange, onShiftChange, onDelete }) => {
  const { attributes, listeners, setNodeRef, transform, transition } =
    useSortable({ id: group.id });

  function tagRender(props) {
    const { label, value, closable, onClose } = props;

    const currentShift = allShifts?.find((shift) => shift._id === value);
    return currentShift ? (
      <Tag
        color={currentShift.color}
        closable={closable}
        onClose={onClose}
        style={{ marginRight: 3, marginBottom: 3 }}
      >
        {label}
      </Tag>
    ) : (
      <></>
    );
  }

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    background: '#fafafa',
    borderRadius: '8px',
    width: '15vw',
  };

  const [isHovering, setIsHovering] = useState(false);

  const handleMouseEnter = () => {
    setIsHovering(true);
  };

  const handleMouseLeave = () => {
    setIsHovering(false);
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <Card style={{ minHeight: '15vh' }}>
        <Input
          placeholder="שם הקבוצה"
          required
          value={group.name}
          onChange={(e) => onTitleChange(index, e.target.value)}
          style={{ marginBottom: 8 }}
        />
        <Select
          mode="multiple"
          placeholder="בחר משמרות"
          value={group.shifts}
          tagRender={tagRender}
          onChange={(value) => onShiftChange(index, value)}
          style={{ width: '100%' }}
          onMouseDown={(e) => e.stopPropagation()}
        >
          {allShifts.map((shift) => (
            <Option key={shift?._id?.toString()} value={shift._id}>
              {shift.team[0].name + ' - ' + shift.title}
            </Option>
          ))}
        </Select>
        {isHovering && (
          <Tooltip color="gray" title="הסרה מהשיבוץ">
            <div className={styles['Xbtn']} onClick={() => onDelete(index)}>
              <CloseCircleFilled />
            </div>
          </Tooltip>
        )}
      </Card>
    </div>
  );
};

const Step2: FunctionComponent<StepProps> = ({
  setStep,
  selectedTableShift,
  initialGroups,
  onChange,
  onSave,
  tableShifts,
  mode,
  table,
  tableTeams,
}) => {
  const [groups, setGroups] = useState<Group[]>(
    initialGroups.length > 0
      ? initialGroups
      : [{ id: 'group-1', name: '', shifts: [] }],
  );

  const [modalDrafted, setModalDrafted] = useState<boolean>(false);
  const [draftedTable, setDraftedTable] = useState<IInterTeamTablePopulate>();
  const appState = useAppState();

  const addGroup = () => {
    const newGroups = {
      id: `group-${groups.length + 1}`,
      name: '',
      shifts: [],
    };

    setGroups((prevGroups) => [...prevGroups, newGroups]);
  };
  const handleDeleteGroup = (index: number) => {
    const newGroups = [...groups];
    newGroups.splice(index, 1);
    setGroups(newGroups);
  };
  const handleTitleChange = (index: number, newTitle: string) => {
    const newGroups = [...groups];
    newGroups[index].name = newTitle;
    setGroups(newGroups);
  };

  const handleShiftsChange = (index: number, newShifts: string[]) => {
    const newGroups = [...groups];
    newGroups[index].shifts = newShifts;
    setGroups(newGroups);
  };

  const getAvailableShifts = (currentGroupIndex: number) => {
    const assignedShiftIds = new Set(
      groups
        ?.filter((_, index) => index !== currentGroupIndex)
        .flatMap((group) => group.shifts),
    );

    return tableShifts?.filter((shift) => {
      return (
        selectedTableShift?.includes(shift?._id?.toString() ?? '') &&
        !assignedShiftIds.has(shift?._id?.toString() ?? '')
      );
    });
  };

  const handleDragEnd = (event: any) => {
    const { active, over } = event;
    if (active.id !== over.id) {
      const oldIndex = groups.findIndex((g) => g.id === active.id);
      const newIndex = groups.findIndex((g) => g.id === over.id);
      setGroups((groups) => arrayMove(groups, oldIndex, newIndex));
    }
  };

  useEffect(() => {
    onChange(groups);
  }, [groups, onChange]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
  );


  return (
    <>
      <div style={{ marginBottom: 20 }}>
        <h3>קיבוץ משמרות וסדר הופעה בטבלה</h3>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1vw' }}>
          <Button
            style={{
              width: '3vw',
              fontWeight: 'bold',
              fontSize: '22px',
              height: '11vh',
              borderRadius: '10%',
            }}
            onClick={addGroup}
          >
            +
          </Button>
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              overflowX: 'auto',
              overflowY: 'auto',
              minWidth: '50vw',
              border: '1px solid #d9d9d9',
              borderRadius: '10px',
              backgroundColor: '#dde9f8',
              padding: '0 10px',
            }}
          >
            <div
              style={{
                display: 'flex',
                width: 'fit-content',
                justifyContent: 'flex-start',
                gap: '1vw',
                minWidth: '60vw',
                backgroundColor: 'white',
                borderRadius: '10px',
                marginTop: 10,
                marginBottom: 15,
              }}
            >
              {groups.map((_, index) => (
                <div
                  key={index}
                  style={{
                    display: 'flex',
                    justifyContent: 'center',
                    width: '15vw',
                    height: 25,
                    borderRadius: '50%',
                    textAlign: 'center',
                    fontWeight: 'bold',
                    fontSize: 16,
                  }}
                >
                  <div
                    style={{
                      height: 25,
                      width: 25,
                      borderRadius: '50%',
                      border: '1px solid black',
                    }}
                  >
                    {index + 1}
                  </div>
                </div>
              ))}
            </div>

            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext
                items={groups.map((g) => g.id)}
                strategy={horizontalListSortingStrategy}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 20,
                    width: 'fit-content',
                    marginBottom: 20,
                  }}
                >
                  {groups.map((group, index) => (
                    <SortableGroupCard
                      key={group.id}
                      group={group}
                      index={index}
                      allShifts={getAvailableShifts(index) ?? []}
                      onTitleChange={handleTitleChange}
                      onShiftChange={handleShiftsChange}
                      onDelete={handleDeleteGroup}
                    />
                  ))}
                </div>
              </SortableContext>
            </DndContext>
          </div>
        </div>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <Button onClick={() => setStep(1)}>חזור</Button>
        {/* <Button onClick={() => setModalTest(true)}>בדוק טבלה</Button> */}
{/* 
        <Button
          type="primary"
          disabled={
            (getAvailableShifts(groups.length)?.length ?? 0) > 0 ||
            groups.some((item) => item.name === '')
          }
          onClick={() => onDrafted(groups)}
        >
          הצגת טיוטה
        </Button> */}

        <Button
          type="primary"
          disabled={
            (getAvailableShifts(groups.length)?.length ?? 0) > 0 ||
            groups.some((item) => item.name === '')
          }
          onClick={() => onSave(groups)}
        >
          {mode === 'update' ? 'עדכון טבלה' : 'יצירת טבלה'}
        </Button>
      </div>
      <Modal
        open={modalDrafted}
        onCancel={() => setModalDrafted(false)}
        height={'100%'}
        width={'100%'}
        footer={null}
      >
        <div>
          <h2>טבלה לבדיקה</h2>
          {draftedTable && (
            <DepartmentTable interTeamTable={draftedTable} draftMode={true} />
          )}
        </div>
      </Modal>
    </>
  );
};

export default Step2;
