import React, { useEffect, useState, useMemo } from 'react';
import { Form, Modal, Menu, Button, notification } from 'antd';
import dayjs, { Dayjs } from 'dayjs';
import styles from './vacationModal.module.css';
import { PopulateUser } from '../../../utils/types';
import { useAppState } from '../../../state/appState';
import axios from 'axios';
import CertificatesTab from '../ModalTabs/CertificatesTab';
import HistoryTab from '../ModalTabs/HistoryTab';
import NewRequestForm from "../ModalTabs/NewRequestForm"
export type updateData = {
  title: string;
  color: string;
  startDate: Date;
  startTime: string;
  endTime: string;
  description: string;
  users: PopulateUser[];
};

const pendingRequestsByUser = new Map<string, any[]>();
export const getPendingRequestsCount = (userId: string): number => {
  return (pendingRequestsByUser.get(userId)?.length ?? 0) as number;
};

interface Props {
  onClose: () => void;
}

const VacationModal: React.FC<Props> = ({ onClose }) => {
  const [data, setData] = useState<any | null>(null);
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [title, setTitle] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [disabledDates, setDisabledDates] = useState([]);
  const [startTime, setStartTime] = useState<Dayjs | null>(null);
  const [endTime, setEndTime] = useState<Dayjs | null>(null);
  const [startDateValue, setStartDateValue] = useState<Dayjs | null>(null);
  const [endDateValue, setEndDateValue] = useState<Dayjs | null>(null);

  const [requestType, setRequestType] = useState<null | 'new' | 'certificates' | 'history'>('new');
  const [pendingData, setPendingData] = useState<any[]>([]);
  const [historyData, setHistoryData] = useState<any[]>([]);

  const myUrl = process.env.REACT_APP_SERVER;
  const appState = useAppState();
  const userId = appState.userInfo?._id;
  const userName = appState.userInfo?.name;
  const userToken = document.cookie.match(/user-token=([^;]+)/);
  const currentUserRole = appState.userInfo?.role;

  const vacationTypes = useMemo(() => {
    const allShiftData = appState.activeTeamShiftsAllTypes
      ?.filter((shift) => shift.type === 'absence' && !shift.archives && shift.isActive)
      ?.map((shift) => shift.title)
      ?.filter((title): title is string => Boolean(title)) || [];

    const uniqueTitles = allShiftData.filter((title, index) => allShiftData.indexOf(title) === index);
    const sorted = uniqueTitles.sort();
    if (!sorted.includes('אחר')) sorted.push('אחר');
    return sorted;
  }, [appState.activeTeamShiftsAllTypes]);

  useEffect(() => {
    if (data && Array.isArray(data)) {
      pendingRequestsByUser.clear();
      data.filter((r: any) => r.status === 'pending').forEach((request) => {
        const id = request.requestedBy;
        const existing = pendingRequestsByUser.get(id) || [];
        pendingRequestsByUser.set(id, [...existing, request]);
      });
      setPendingData(data.filter((item: any) => item.status === 'pending'));
      setHistoryData(data.filter((item: any) => item.status !== 'pending'));
    }
  }, [data]);

  useEffect(() => {
    if (currentUserRole === 'departmentLead') {
      setRequestType('certificates');
      certificates();
    }
  }, []);

  const menuItems: { key: string; label: string }[] = [
    ...(currentUserRole !== 'departmentLead' ? [{ key: 'new', label: 'בקשה חדשה' }] : []),
    { key: 'certificates', label: 'אישורים' },
    { key: 'history', label: 'היסטוריית חופשות' },
  ];

  const handleMenuClick = (key: string) => {
    if (key === 'new') setRequestType('new');
    else if (key === 'certificates') { setRequestType('certificates'); certificates(); }
    else if (key === 'history') { setRequestType('history'); certificates(); }
  };


  const handleSubmit = async () => {
    if (title.trim().length < 3 || description.length < 3) {
      notification.error({ key: `date-${Date.now()}`, message: '!כותרת ותיאור חייב להיות לפחות 3 תווים' });
      return;
    } else if (!startDate || !endDate) {
      notification.error({ key: `date-${Date.now()}`, message: '!נא למלא תאריכים' });
      return;
    }

    if (title === 'אחר') {
      if (!startTime || !endTime) {
        notification.error({ key: `date-${Date.now()}`, message: '!נא למלא שעת התחלה וסיום' });
        return;
      }

      if (endTime.isBefore(startTime) || endTime.isSame(startTime)) {
        notification.error({ key: `date-${Date.now()}`, message: '!שעת סיום חייבת להיות אחרי שעת התחלה' });
        return;
      }
    }

    try {
      const response = await axios.post(
        `${myUrl}/vacation/create`,
        {
          requestedBy: userId,
          fullName: userName,
          title: title,
          description: description,
          startDate: startDate,
          endDate: endDate,
          startTime: startTime ? startTime.format('HH:mm') : null,
          endTime: endTime ? endTime.format('HH:mm') : null,
        },
        { withCredentials: true, headers: { Authorization: `Bearer ${userToken && userToken[1]}` } }
      );

      if (response.status === 201) {
        notification.success({ key: `date-${Date.now()}`, message: '!הבקשה נשלחה' });
      }
    } catch (error) {
      notification.error({ key: `date-${Date.now()}`, message: '!שגיאה בשליחת הבקשה' });
    } finally {
      onClose();
    }
  };

  const certificates = async () => {
    try {
      const response = await axios(`${myUrl}/vacation/get-request`, {
        withCredentials: true,
        headers: { Authorization: `Bearer ${userToken && userToken[1]}` },
      });
      if (response.status === 200) setData(response.data.vacationRequest);
    } catch (error) {
      notification.error({ message: '!שגיאת מערכת' });
    }
  };

  const footer = (
    <div className={styles['footer-container']}>
      <Button className={`${styles['submit-button']} no-dark-btn`} onClick={handleSubmit}>שליחה</Button>
    </div>
  );

  return (

    <Modal
      footer={requestType === 'new' ? footer : null}
      centered
      width={800}
      styles={{
        content: {
          direction: 'rtl',
          backgroundColor: 'var(--background-color)',
          height: '750px'
        },
      }}
      classNames={{ content: styles['content'], body: styles['body'] }}
      open
      onCancel={onClose}
    >
<Menu
  mode="horizontal"
  rootClassName={styles['menu-header']}
  style={{ justifyContent: 'center' }}
  className={styles['menu-header']}
  items={menuItems}
  defaultSelectedKeys={[menuItems[0].key]} // תיקון לבראנץ של חיים
  onClick={(e) => handleMenuClick(e.key)}
/>

      <div className={styles['modal-title']}>בחירה לפי סוגים של חופשה</div>

      <Form>
        {requestType === 'new' ? (
          <NewRequestForm
            title={title}
            setTitle={setTitle}
            description={description}
            setDescription={setDescription}
            startDateValue={startDateValue}
            setStartDateValue={setStartDateValue}
            setStartDate={setStartDate}
            endDateValue={endDateValue}
            setEndDateValue={setEndDateValue}
            setEndDate={setEndDate}
            startTime={startTime}
            setStartTime={setStartTime}
            endTime={endTime}
            setEndTime={setEndTime}
            disabledDates={disabledDates}
            vacationTypes={vacationTypes}
          />
        ) : requestType === 'certificates' ? (
          <CertificatesTab
            data={pendingData}
            currentUserRole={currentUserRole}
            activeTeamShiftsAllTypes={appState.activeTeamShiftsAllTypes}
            onRefresh={certificates}
          />
        ) : (
          <HistoryTab
            data={historyData}
            activeTeamShiftsAllTypes={appState.activeTeamShiftsAllTypes}
          />
        )}
      </Form>
    </Modal>
  );
};

export default VacationModal;
