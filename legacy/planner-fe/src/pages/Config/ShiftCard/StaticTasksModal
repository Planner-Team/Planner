import { useEffect, useState, type Dispatch, type SetStateAction } from 'react';
import { observer } from 'mobx-react';
import { useAppState } from '../../../state/appState';
import { Button, Tooltip } from 'antd';
import styles from './StaticTasksModal.module.css';
import { format } from 'date-fns';
import { he } from 'date-fns/locale/he';
import { PlusOutlined } from '@ant-design/icons';
import { Shift } from '../../../utils/types';
import { getTextColor } from '../../../utils/getTextColor';
import TaskInput from '../../TeamPlan/TaskModal/TaskInput/TaskInput';

type DayKey =
  | 'sunday'
  | 'monday'
  | 'tuesday'
  | 'wednesday'
  | 'thursday'
  | 'friday'
  | 'saturday';

interface Props {
  shift: Shift;
  visible: boolean;
  setModalStaticTasks: Dispatch<SetStateAction<boolean>>;
}

const StaticTasksModal = observer((props: Props) => {
  const appState = useAppState();

  const [completedTasks, setCompletedTasks] = useState<Record<string, boolean[]>>({});
  const [selectedDayIndex, setSelectedDayIndex] = useState(0);
  const [dailyTasks, setDailyTasks] = useState<Record<DayKey, string[]>>({
    sunday: [],
    monday: [],
    tuesday: [],
    wednesday: [],
    thursday: [],
    friday: [],
    saturday: [],
  });

  const canAddTask = (dayKey: DayKey) =>
    (props.shift.daysOfWeek as string[]).includes(dayKey);

  useEffect(() => {
    const initDailyTasks: Record<DayKey, string[]> = {
      sunday: [],
      monday: [],
      tuesday: [],
      wednesday: [],
      thursday: [],
      friday: [],
      saturday: [],
    };

    if (props.shift.dailyTasks) {
      props.shift.dailyTasks.forEach((dailyTask) => {
        const dayKey = dailyTask.day.toLowerCase() as DayKey;
        if (dayKey in initDailyTasks) {
          initDailyTasks[dayKey] = dailyTask.tasks.filter((task) => task !== '');
        }
      });
    } else {
      props.shift.daysOfWeek.forEach((day) => {
        const dayKey = day.toLowerCase() as DayKey;
        if (dayKey in initDailyTasks) {
          initDailyTasks[dayKey] = [];
        }
      });
    }

    setDailyTasks(initDailyTasks);

    // Get the first day in the range that is part of the shift
    const firstSelectableIndex = appState.dateRange.findIndex((date) => {
      const dayKey = format(date, 'EEEE').toLowerCase() as DayKey;
      return canAddTask(dayKey);
    });

    setSelectedDayIndex(firstSelectableIndex >= 0 ? firstSelectableIndex : 0);
  }, [props.visible]);

  const addTask = (day: DayKey) => {
    setDailyTasks((prev) => ({
      ...prev,
      [day]: [...(prev[day] || []), ''],
    }));
  };

  const deleteTask = (day: DayKey, taskIndex: number) => {
    setDailyTasks((prev) => {
      const tasks = prev[day] || [];
      return { ...prev, [day]: tasks.filter((_, i) => i !== taskIndex) };
    });
  };

  const changeTask = (day: DayKey, taskIndex: number, newTaskName: string) => {
    setDailyTasks((prev) => {
      const tasks = prev[day] || [];
      return {
        ...prev,
        [day]: tasks.map((task, i) =>
          i === taskIndex ? (newTaskName.trim().length > 0 ? newTaskName : '') : task,
        ),
      };
    });
  };

  const saveUpdate = () => {
    if (props.shift._id) {
      const dailyTasksArray = Object.keys(dailyTasks).map((day) => ({
        day,
        tasks: dailyTasks[day as DayKey].filter((mission) => mission !== ''),
      }));

      const filteredDailyTasks = dailyTasksArray.filter((day) => day.tasks.length > 0);

      appState.updateDailyTasks(props.shift._id.toString(), filteredDailyTasks);

      setDailyTasks(() => {
        const next: Record<DayKey, string[]> = {
          sunday: [],
          monday: [],
          tuesday: [],
          wednesday: [],
          thursday: [],
          friday: [],
          saturday: [],
        };
        filteredDailyTasks.forEach((dayTask) => {
          next[dayTask.day as DayKey] = dayTask.tasks;
        });
        return next;
      });

      props.setModalStaticTasks(false);
    }
  };

  function isAmOrPm(time: string) {
    const hours = parseInt(time?.split(':')[0]);
    return hours < 12 ? 'AM' : 'PM';
  }

  const selectedDate = appState.dateRange[selectedDayIndex];
  const selectedDayKey = format(selectedDate, 'EEEE').toLowerCase() as DayKey;
  const shiftColor = props.shift.color;
  const shiftTextColor = getTextColor(shiftColor);

  return (
    <div className={styles.modal}>
      <div className={styles.header} style={{ backgroundColor: shiftColor, color: shiftTextColor }}>
        <h1 className={styles.title}>{props.shift.title}</h1>
        <div className={styles.timeBadge} style={{ direction: 'ltr' }}>
          {props.shift?.startTime} {isAmOrPm(props.shift?.startTime)} - {props.shift?.endTime}{' '}
          {isAmOrPm(props.shift?.endTime)}
        </div>
      </div>

      <div className={styles.body}>
        {/* Sidebar – day selector */}
        <div className={styles.sidebar}>
          {appState.dateRange.map((date, index) => {
            const dayKey = format(date, 'EEEE').toLowerCase() as DayKey;
            const isSelectable = canAddTask(dayKey);
            const hasTasks = (dailyTasks[dayKey]?.length ?? 0) > 0;
            const isSelected = index === selectedDayIndex;

            return (
              <button
                key={dayKey + index}
                className={`${styles.dayButton} ${isSelected ? styles.dayButtonActive : ''} ${
                  !isSelectable ? styles.dayButtonDisabled : ''
                } no-dark-btn`}
                style={isSelected && isSelectable ? { backgroundColor: shiftColor, color: shiftTextColor } : {}}
                disabled={!isSelectable}
                onClick={() => {
                  if (isSelectable) setSelectedDayIndex(index);
                }}
              >
                <span className={styles.dayName}>{format(date, 'EEEE', { locale: he })}</span>
                <span className={styles.dayMeta}>
                  {format(date, 'd/M')}
                  {hasTasks && <span className={styles.dot}>•</span>}
                </span>
              </button>
            );
          })}
        </div>

        {/* Main content – tasks for the selected day */}
        <div className={styles.mainContent}>
          <div className={styles.selectedDayHeader}>
            <span className={styles.selectedDayName}>
              {format(selectedDate, 'EEEE', { locale: he })}
            </span>
            <span className={styles.selectedDayDate}>{format(selectedDate, 'dd/MM/yyyy')}</span>
          </div>

          <div className={styles.taskList}>
            {dailyTasks[selectedDayKey]?.map((task, taskIndex) => (
              <div className={styles.taskItem} key={`${selectedDayKey}-${taskIndex}`}>
                <TaskInput
                
                  value={task}
                  checked={completedTasks[selectedDayKey]?.[taskIndex] || false}
                  editable={true}
                  placeholder="הקלד משימה"
                  
                  onEnterPress={(e) => changeTask(selectedDayKey, taskIndex, e!)}
                  onCheckedChange={(checked) => {
                    setCompletedTasks((prev) => {
                      const currentDayTasks = prev[selectedDayKey] ? [...prev[selectedDayKey]] : [];
                      currentDayTasks[taskIndex] = checked;
                      return { ...prev, [selectedDayKey]: currentDayTasks };
                    });
                  }}
                  onDelete={() => deleteTask(selectedDayKey, taskIndex)}
                />
              </div>
            ))}

            {dailyTasks[selectedDayKey]?.length === 0 && (
              <div className={styles.emptyState}>אין משימות להיום</div>
            )}
          </div>

          {canAddTask(selectedDayKey) && (
            <div className={styles.addButtonWrapper}>
              <Tooltip title="הוספת משימה">
                <button
                  type="button"
                  className={`${styles.addTaskButton} no-dark-btn`}
                  onClick={() => addTask(selectedDayKey)}
                >
                  <PlusOutlined />
                </button>
              </Tooltip>
            </div>
          )}
        </div>
      </div>

      <div className={styles.footer}>
        <Button className={`${styles.saveButton} no-dark-btn`} style={{backgroundColor: shiftColor}} onClick={saveUpdate}>
          שמור
        </Button>
      </div>
    </div>
  );
});

export default StaticTasksModal;