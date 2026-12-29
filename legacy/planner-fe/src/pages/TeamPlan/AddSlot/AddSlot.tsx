import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Button, Form, Modal, notification, Radio, RadioChangeEvent } from 'antd';
import { CloseOutlined, UserAddOutlined } from '@ant-design/icons';
import { observer } from 'mobx-react';
import { useAppState } from '../../../state/appState';
import TitleInput from './TitleInput/TitleInput';
import TimePicker from './TimePicker/TimePicker';
import ColorPicker from './ColorPicker/ColorPicker';
import SelectUsers from './SelectUsers/SelectUsers';
import Textarea from './Textarea/Textarea';
import formatDate from '../../../utils/formatDate';
import { PopulateUser, Shift } from '../../../utils/types';
import getUserDataForTeam from '../../../utils/archiveState';
import styles from './AddSlot.module.css';
import { ReactComponent as CalendarIcon } from '../../../media/addSlotModal/calendar.svg';
import { ReactComponent as DescriptionIcon } from '../../../media/addSlotModal/description.svg';
import { ReactComponent as ClockIcon } from '../../../media/addSlotModal/clock.svg';

export type UpdateData = {
  title: string;
  color: string;
  startDate: Date;
  startTime: string;
  endTime: string;
  description: string;
  users: PopulateUser[];
  staffing?: number;
};

interface Props {
  onClose: () => void;
  data?: UpdateData | null;
  slotId?: string | null;
  shiftId?: string | null;
}

const AddEventModal: React.FC<Props> = observer(
  ({ onClose, data, shiftId, slotId }) => {
    const [form] = Form.useForm();

    // ----- local state -------------------------------------------------
    const [title, setTitle] = useState<string>('');
    const [color, setColor] = useState<string>('#26bfbf');
    const [startDate, setStartDate] = useState<Date>(() => {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      return date;
    });
    const [startTime, setStartTime] = useState('00:00');
    const [endTime, setEndTime] = useState('');
    const [description, setDescription] = useState('');
    const [descriptionFocus, setDescriptionFocus] = useState<boolean>(false);
    const [deleteModal, setDeleteModal] = useState<boolean>(false);
    const [selectedUsers, setSelectedUsers] = useState<PopulateUser[]>([]);

    const appState = useAppState();

    // ----- derived data ------------------------------------------------
    const commonConditions = useCallback(
      (user: PopulateUser) =>
        user.active &&
        !getUserDataForTeam(user, appState.activeTeamId ?? '').archive &&
        (user.role === 'teamLead' || user.role === 'readonly'),
      [appState.activeTeamId],
    );

    const usersActive = useMemo<PopulateUser[]>(() => {
      if (!appState.activeTeamUsers) return [];
      return appState.activeTeamUsers
        .filter(commonConditions)
        .filter((user) => {
          if (user.isonCall) {
            const activeDates = user.activeDates.find(
              (a) => a.team === appState.activeTeamId,
            );
            const target = new Date(startDate);
            target.setHours(0, 0, 0, 0);
            return (
              activeDates?.date.some((d) => {
                const dt = new Date(d);
                dt.setHours(0, 0, 0, 0);
                return dt.getTime() === target.getTime();
              }) ?? false
            );
          }
          return true;
        });
    }, [
      appState.activeTeamUsers,
      appState.activeTeamId,
      startDate,
      commonConditions,
    ]);

    // ----- validation --------------------------------------------------
    const validateFields = useCallback((): boolean => {
      return (
        title.trim().length > 0 &&
        startTime.trim().length > 0 &&
        endTime.trim().length > 0 &&
        selectedUsers.length > 0
      );
    }, [title, startTime, endTime, selectedUsers]);

    // ----- helpers -----------------------------------------------------
    const notifyMissing = useCallback(() => {
      notification.error({
        key: `missing-${Date.now()}`,
        message: 'חסרים פרטים',
        duration: 3,
      });
    }, []);

    const notifyError = useCallback((msg: string) => {
      notification.error({
        key: `error-${Date.now()}`,
        message: msg,
        duration: 3,
      });
    }, []);

    const getDefaultDate = useCallback(() => {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      return d;
    }, []);

    // ----- reset state -------------------------------------------------
    const resetState = useCallback(() => {
      setTitle('');
      setColor('#26bfbf');
      setStartDate(getDefaultDate());
      setStartTime('00:00');
      setEndTime('');
      setDescription('');
      setSelectedUsers([]);
      setDescriptionFocus(false);
    }, [getDefaultDate]);

    // ----- build shift object -----------------------------------------
    const buildShift = useCallback((): Shift => {
      return {
        title,
        color,
        type: 'shift',
        startTime,
        endTime,
        isFullDay: false,
        daysOfWeek: [],
        notes: description,
        team: appState.activeTeamId ? [appState.activeTeamId] : [],
        archives: true,
        isActive: true,
        nonRecurring: true,
        isDepartment: false,
        isOperational: false,
        scaleValue: 1,
        staffing: 0,
      };
    }, [
      title,
      color,
      startTime,
      endTime,
      description,
      appState.activeTeamId,
    ]);

    // ----- handlers ----------------------------------------------------
    const handleStartDateChange = useCallback((e: RadioChangeEvent) => {
      setStartDate(new Date(e.target.value));
    }, []);

    const handleDescriptionClick = () => {
      setDescriptionFocus(true);
    };

    const handleUpdate = useCallback(async () => {
      if (!validateFields()) {
        notifyMissing();
        return;
      }
      if (!appState.activeTeamId || !shiftId || !slotId) {
        notifyError('שגיאה – חסר מידע');
        return;
      }

      try {
        const shift: Shift = buildShift();
        await appState.fetchUpdateShift(shift, shiftId, false);
        await appState.updateSlot(
          {
            shift: shiftId,
            date: startDate.toJSON(),
            users: selectedUsers.map((u) => u._id.toString()),
            teamLeadNote: '',
          },
          slotId,
        );
        resetState();
        onClose();
      } catch {
        notifyError('שגיאה בעדכון המשמרת');
      }
    }, [
      validateFields,
      notifyMissing,
      notifyError,
      appState.activeTeamId,
      shiftId,
      slotId,
      buildShift,
      startDate,
      selectedUsers,
      resetState,
      onClose,
    ]);

    const handleDelete = useCallback(async () => {
      if (!slotId) return;

      try {
        await appState.deleteSlot(slotId);
        setDeleteModal(false);
        resetState();
        onClose();
      } catch {
        notifyError('שגיאה במחיקת המשמרת');
      }
    }, [slotId, appState, resetState, onClose, notifyError]);

    const handleSubmit = useCallback(async () => {
      if (!validateFields()) {
        notifyMissing();
        return;
      }
      if (!appState.activeTeamId) {
        notifyError('שגיאה – חסר מידע');
        return;
      }

      try {
        const shift = buildShift();
        const res = await appState.fetchCreateShift(shift);

        if (res.code !== 200 || !res.id) {
          notifyError('שגיאה ביצירת המשמרת');
          return;
        }

        await appState.createSlot({
          shift: res.id,
          date: startDate.toJSON(),
          users: selectedUsers.map((u) => u._id),
          teamLeadNote: '',
        });

        resetState();
        onClose();
      } catch {
        notifyError('שגיאה ביצירת המשמרת');
      }
    }, [
      validateFields,
      notifyMissing,
      notifyError,
      appState.activeTeamId,
      buildShift,
      startDate,
      selectedUsers,
      resetState,
      onClose,
    ]);

    // ----- sync with incoming `data` ----------------------------------
    useEffect(() => {
      if (data) {
        setTitle(data.title || '');
        setColor(data.color || '#26bfbf');
        setStartDate(data.startDate || getDefaultDate());
        setStartTime(data.startTime || '00:00');
        setEndTime(data.endTime || '');
        setDescription(data.description || '');
        setSelectedUsers(data.users || []);
        setDescriptionFocus(true);
      } else {
        resetState();
      }
    }, [data, getDefaultDate, resetState]);

    // ----- render ------------------------------------------------------
    return (
      <div className={styles['form-wrapper']}>
        <div className={styles['form-header']}>
          <Button
            shape="circle"
            onClick={onClose}
            className={styles['close-button']}
          >
            <CloseOutlined />
          </Button>
        </div>

        <Form form={form} onFinish={handleSubmit} layout="vertical">
          <div className={styles.modal}>
            <Form.Item>
              <TitleInput
                placeholder="כותרת"
                value={title}
                onChange={setTitle}
              />
            </Form.Item>

            <Form.Item>
              <ColorPicker onChange={setColor} selectedColor={color} />
            </Form.Item>

            <Form.Item>
              <div className={styles['form-line']}>
                <CalendarIcon />
                <Radio.Group
                  value={startDate.toString()}
                  buttonStyle="solid"
                  onChange={handleStartDateChange}
                  style={{ display: 'flex', gap: '0.3vw' }}
                  className={styles['radio-wrapper']}
                >
                  {appState.dateRange.map((date) => (
                    <Radio.Button
                      key={date.toString()}
                      value={date.toString()}
                      style={{
                        borderRadius: '50%',
                        width: 26,
                        height: 26,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {date.toLocaleDateString('he-IL', {
                        weekday: 'narrow',
                      })}
                    </Radio.Button>
                  ))}
                </Radio.Group>
              </div>
            </Form.Item>

            <Form.Item>
              <div className={styles['form-line']}>
                <DescriptionIcon />
                {descriptionFocus ? (
                  <Textarea value={description} onChange={setDescription} />
                ) : (
                  <div
                    onClick={handleDescriptionClick}
                    className={styles['description-clickable']}
                    style={{ cursor: 'pointer' }}
                  >
                    תיאור המשמרת (אופציונלי)
                  </div>
                )}
              </div>
            </Form.Item>

            <Form.Item>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4vw',
                }}
              >
                <ClockIcon />
                <label>{formatDate(startDate)}</label>
                <TimePicker value={startTime} onChange={setStartTime} />
                -
                <TimePicker
                  start={startTime}
                  value={endTime}
                  onChange={setEndTime}
                />
              </div>
            </Form.Item>

            <Form.Item>
              <div className={styles['form-line']}>
                <UserAddOutlined />
                <SelectUsers
                  users={usersActive}
                  selected={selectedUsers}
                  onChange={setSelectedUsers}
                />
              </div>
            </Form.Item>
          </div>

          <div style={{ display: 'flex', flexDirection: 'row-reverse' }}>
            <Form.Item
              style={{ direction: 'ltr', marginLeft: 10, marginTop: 5 }}
            >
              {data ? (
                <Button type="primary" onClick={handleUpdate}>
                  שמור שינויים
                </Button>
              ) : (
                <Button type="primary" htmlType="submit">
                  שמור
                </Button>
              )}
            </Form.Item>

            {data && (
              <Form.Item
                style={{ direction: 'ltr', marginLeft: 10, marginTop: 5 }}
              >
                <Button
                  danger
                  type="primary"
                  onClick={() => setDeleteModal(true)}
                >
                  מחק משמרת
                </Button>
              </Form.Item>
            )}
          </div>
        </Form>

        <Modal
          open={deleteModal}
          onOk={handleDelete}
          onCancel={() => setDeleteModal(false)}
          okText="כן"
          cancelText="בטל"
          style={{ direction: 'rtl', marginTop: '7vh' }}
          width={600}
        >
          <div>האם אתה בטוח שברצונך למחוק את המשמרת?</div>
        </Modal>
      </div>
    );
  },
);

export default AddEventModal;
