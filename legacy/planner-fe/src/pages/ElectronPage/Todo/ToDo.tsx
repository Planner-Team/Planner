import { useState, useEffect } from 'react';
import UserDetails from './UserDetails/UserDetails';
import { Collapse, Tooltip } from 'antd';
import { FrownOutlined } from '@ant-design/icons';
import style from './ToDo.module.css';
import box from '../../../media/electronPageMedia/box.svg';
import axios from 'axios';
import TextArea from 'antd/es/input/TextArea';
import { useAppState } from '../../../state/appState';
import { observer } from 'mobx-react';

const { Panel } = Collapse;

const ToDo = observer(({ token, name, userName }) => {
  const appState = useAppState();
  const tasks = [...appState.electronOneUser].sort((a, b) => {
    const timeA = a.startTime.split(':').map(Number);
    const timeB = b.startTime.split(':').map(Number);
    return timeA[0] - timeB[0];
  });
  const [slotTask, setSlotTasks] = useState(tasks);

  useEffect(() => {
    setSlotTasks(tasks);
  }, [appState.electronOneUser]);

  const handleCheckboxPersonalTasksChange = async (
    id: string,
    finishOrNot: boolean,
  ) => {
    try {
      const response = await axios.post(
        `${process.env.REACT_APP_SERVER}/tasks/updateSlotTaskElectron`,
        { id: id, check: finishOrNot },
        {
          withCredentials: true,
          headers: { Authorization: `Bearer ${token}` },
        },
      );
    } catch (err) {
      console.error(err);
    }
  };

  const handleCheckboxPublicTasksChange = async (
    id: string,
    checkOrNot: boolean,
  ) => {
    try {
      const response = await axios.put(
        `${process.env.REACT_APP_SERVER}/slots/updateFromElectron`,
        { id: id, check: checkOrNot },
        {
          withCredentials: true,
          headers: { Authorization: `Bearer ${token}` },
        },
      );

      if (response.data.updateSlot) {
        const updateSlotTask = slotTask.map((user: any) => {
          if (user['slotId'] === response.data.updateSlot['_id']) {
            user['globalTasks'] = response.data.updateSlot['globalTasks'];
          }
          return user;
        });
        setSlotTasks(updateSlotTask);
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className={style.collapsContainer}>
      {slotTask.map((item, index) => {
        return (
          <div className={style.container} key={item._id}>
            <div className={style.headerContainer}>
              <div style={{ display: 'flex', alignItems: 'center' }}>
                <img src={box} style={{ marginRight: 5, marginLeft: 5 }} />
                <h4 style={{ display: 'inline-block' }}>
                  {item?.startTime} - {item?.endTime}
                </h4>
              </div>

              <h3 style={{ direction: 'rtl' }}>
                <Tooltip title={item?.shiftName}>
                  {item?.shiftName?.length > 11
                    ? item?.shiftName.substring(0, 11) + '...'
                    : item?.shiftName}
                </Tooltip>
              </h3>
            </div>
            {Boolean(item?.teamLeadNote?.trim()) && (
              <div className={style.noteContainer}>
                <div className={style.note}>
                  <span> עכחח חי : </span>
                  <TextArea
                    disabled={true}
                    className={style.input}
                    maxLength={300}
                    value={item?.teamLeadNote}
                    autoSize={{ minRows: 1, maxRows: 2 }}
                  />
                </div>
              </div>
            )}
            {item?.globalTasks?.length > 0 && (
              <div className={style.globalTasksContainer}>
                {item?.globalTasks.map((itemInObj, taskIndex) => {
                  return (
                    <div
                      className={style.globalTasks}
                      style={{
                        justifyContent: 'normal',
                      }}
                    >
                      <div className={style.taskDetails}>
                        <div className={style.redLine}></div>
                        <div style={{ marginRight: 10 }}>
                          <input
                            style={{
                              transform: 'scale(1.5)',
                              color: 'red',
                            }}
                            checked={itemInObj.completed}
                            type="checkbox"
                            onChange={(
                              e: React.ChangeEvent<HTMLInputElement>,
                            ) => {
                              handleCheckboxPublicTasksChange(
                                itemInObj._id,
                                e.target.checked,
                              );
                            }}
                          />
                        </div>
                        <div className={style.input}>
                          <Tooltip title={itemInObj.task}>
                            {itemInObj.task?.length > 53
                              ? itemInObj.task.substring(0, 53) + '...'
                              : itemInObj.task}
                          </Tooltip>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            <div className={style.collapsContainer}>
              <Collapse
                style={{ direction: 'rtl', width: '80%' }}
                accordion={true}
              >
                <Panel
                  key={index}
                  showArrow={false}
                  header={
                    <UserDetails
                      typeOfShift={'shift'}
                      name={name}
                      workId={appState.userInfo?.workId}
                      userName={userName}
                      infoBySlot={false}
                    />
                  }
                >
                  {item?.taskByUser[0]?.tasks?.length > 0 ? (
                    <div className={style.optionContainer}>
                      {item?.taskByUser[0]?.tasks?.map((task, taskIndex) => {
                        return (
                          <div
                            className={style.userTaskInputContainer}
                            style={{
                              justifyContent: 'normal',
                            }}
                            key={taskIndex}
                          >
                            <div className={style.userDetailes}>
                              <div className={style.redLine}></div>
                              <div style={{ marginRight: 10 }}>
                                <input
                                  style={{
                                    transform: 'scale(1.5)',
                                    color: 'red',
                                  }}
                                  checked={task?.completed}
                                  type="checkbox"
                                  onChange={(
                                    e: React.ChangeEvent<HTMLInputElement>,
                                  ) => {
                                    handleCheckboxPersonalTasksChange(
                                      task._id,
                                      e.target.checked,
                                    );
                                  }}
                                />
                              </div>
                            </div>
                            <div className={style.input}>
                              <Tooltip title={task.task}>
                                {task.task?.length > 48
                                  ? task.task.substring(0, 48) + '...'
                                  : task.task}
                              </Tooltip>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'center',
                        alignItems: 'center',
                        gap: 10,
                      }}
                    >
                      <span style={{ fontSize: 20 }}>אין משימות כרגע</span>
                      <FrownOutlined style={{ fontSize: 20 }} />
                    </div>
                  )}
                </Panel>
              </Collapse>
            </div>
          </div>
        );
      })}
    </div>
  );
});

export default ToDo;
