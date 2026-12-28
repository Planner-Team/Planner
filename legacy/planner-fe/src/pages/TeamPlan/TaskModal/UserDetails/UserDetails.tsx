import style from './UserDetails.module.css';
import frame from '../../../../media/task/Frame.svg';
import Photo from '../../../../utils/Photo';
import TaskInput from '../TaskInput/TaskInput';
import { PlusOutlined } from '@ant-design/icons';
import { useEffect, useState } from 'react';
import { observer } from 'mobx-react';
import { calendarUIStore } from '../../../../state/CalendarUIStore';

type UserDetailsProps = {
  typeOfShift?: string;
  singleUserTask: {
    user: { name: string; username: string; workId?: string };
    tasks: Array<{ task: string; completed: boolean }>;
  };
  isExpanded?: boolean;
  onToggle?: () => void;
  shiftColor?: string;
  onTaskChecked?: (checked: boolean, taskIndex: number) => void;
  onSaveTask?: (taskIndex: number, newValue: string) => void;
  onDeleteTask?: (taskIndex: number) => void;
  onAddTask?: (taskValue: string) => void;
  isAdmin?: boolean;
  showTasks?: boolean;
  tourTarget?: boolean;
};

const UserDetails = ({ showTasks = true, isExpanded = false, ...props }: UserDetailsProps) => {
    const [isAdding, setIsAdding] = useState<boolean>(false);
    const tourAddTaskActive =
      calendarUIStore.tourAddTaskToken > 0 && calendarUIStore.tourAddTaskOpen;

    // Tour-driven: open/close the "add task" input.
    useEffect(() => {
      if (calendarUIStore.tourAddTaskToken === 0) return;
      setIsAdding(calendarUIStore.tourAddTaskOpen);
    }, [calendarUIStore.tourAddTaskToken]);
if (!showTasks) {
    return (
      <div className={style.userPanel}>
        <div className={style.presntUserContainer}>
          <div className={style.userInfo}>
            <div className={style.photoContainer}>
              <Photo
                big={false}
                workId={props.singleUserTask?.user?.workId}
                username={props.singleUserTask.user.username}
                name={props.singleUserTask?.user?.name}
              />
            </div>
            <div className={style.userInfoContainer}>
              <span className={style.headerText}>{props.singleUserTask?.user?.name}</span>
              <span className={style.usernameText}>{props.singleUserTask?.user?.username}</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const handleContainerClick = (e: React.MouseEvent) => {
    e.stopPropagation();

    const target = e.target as HTMLElement;

    if (
      target.closest('button') ||
      target.closest('input') ||
      target.closest('[role="checkbox"]') ||
      target.closest('.userInfoContainer') ||
      target.closest('.tasksSection') ||
      target.closest('.tasksInline') ||
      target.closest('.addTaskRow')
    ) {
      return;
    }

    props.onToggle?.();
  };

  return (
    <div className={style.userPanel}>
      <div className={style.presntUserContainer}>
        <div
          className={style.userInfo}
          data-tour={props.tourTarget ? 'tour-user-row' : undefined}
          onClick={handleContainerClick}
        >
          <div className={style.photoContainer}>
            <Photo
              big={false}
              workId={props.singleUserTask?.user?.workId}
              username={props.singleUserTask.user.username}
              name={props.singleUserTask?.user?.name}
            />
          </div>

          <div className={style.userInfoContainer}>
            <span className={style.headerText}>{props.singleUserTask?.user?.name}</span>
            <span className={style.usernameText}>{props.singleUserTask?.user?.username}</span>
          </div>

          {props.typeOfShift === 'shift' && (
            <div className={style.iconContainer}>
              <img src={frame} alt="" />
            </div>
          )}
        </div>

        {isExpanded && (
          <div
            className={style.tasksSection}
            data-tour={props.tourTarget ? 'tour-user-expanded' : undefined}
          >
            {(props.singleUserTask.tasks.length > 0 || isAdding) && (
              <div className={style.tasksInline}>
                {props.singleUserTask.tasks.map((task, taskIndex) => (
                  <TaskInput
                    key={taskIndex}
                    value={task.task}
                    checked={task.completed}
                    editable={props.isAdmin}
                    onCheckedChange={(checked) => props.onTaskChecked?.(checked, taskIndex)}
                    onEnterPress={(newValue) => props.onSaveTask?.(taskIndex, newValue!)}
                    onDelete={() => props.onDeleteTask?.(taskIndex)}
                  />
                ))}

                {isAdding && (
                  <TaskInput
                    value=""
                    editable={props.isAdmin}
                    defaultEditing
                    continueOnEnter
                    stayOpen={tourAddTaskActive}
                    onEnterPress={(newValue) => {
                      if (newValue!.trim()) {
                        props.onAddTask?.(newValue!.trim());
                      }
                    }}
                    onEditEnd={() => {
                      if (!tourAddTaskActive) setIsAdding(false);
                    }}
                    tourTarget
                  />
                )}
              </div>
            )}

            {!isAdding && props.typeOfShift === 'shift' && props.isAdmin && (
              <div className={style.emptyContent}>
                <div
                  className={style.addTaskRow}
                  data-tour="tour-add-task"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsAdding(true);
                  }}
                >
                  <PlusOutlined />
                  <span>הוסף משימה למשתמש</span>
                </div>

                {props.singleUserTask.tasks.length === 0 && props.typeOfShift === 'shift' && (
                  <span className={style.emptyState}>אין משימות, לחץ להוספת משימה</span>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default observer(UserDetails);