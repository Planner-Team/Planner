import { observer } from 'mobx-react';
import { Result } from 'antd';
import TaskModal from '../../pages/TeamPlan/TaskModal/TaskModal';
import { useAppState } from '../../state/appState';

interface TaskListByDayProps {
    slotsByDay: Array<{
        slot: any;
        slotTask: any;
    }>;
}

const TaskListByDay = observer(({ slotsByDay }: TaskListByDayProps) => {
    const appState = useAppState();

    if (slotsByDay.length === 0) {
        return (
            <div style={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                height: '100%',
                minHeight: '200px'
            }}>
                <Result status="500" title="כרגע אין משימות" />
            </div>
        );
    }

    return (
        <div
            className="task-list-content"
            style={{
                display: 'flex',
                flexDirection: 'column',
                height: '100%',
                overflow: 'hidden'
            }}
        >
            <h3 style={{
                marginBottom: '16px',
                textAlign: 'center',
                borderBottom: '1px solid #eee',
                paddingBottom: '12px'
            }}>
                משימות היום
            </h3>
            <div style={{
                flex: 1,
                overflowY: 'auto',
                paddingRight: '8px'
            }}>
                {slotsByDay.map((s) => (
                    <div key={s.slot._id} style={{ marginBottom: 16 }}>
                        <TaskModal
                            slotTask={s.slotTask}
                            slot={s.slot}
                            userInfo={appState.userInfo}
                            typeOfShift={'shift'}
                        />
                    </div>
                ))}
            </div>
        </div>
    );
});

export default TaskListByDay;