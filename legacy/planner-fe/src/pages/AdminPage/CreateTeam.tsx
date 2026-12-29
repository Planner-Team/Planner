import {
  Button,
  Form,
  Input,
  notification,
  Select,
  Tooltip,
  Modal,
} from 'antd';
import React, { useState } from 'react';
import { useAppState } from '../../state/appState';
import { Team, TypeOfTeam } from '../../utils/types';
import mongoose from 'mongoose';
import UsersScreen from '../Users/UsersScreen';
import { CloseOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import style from './adminPage.module.css';
import { observer } from 'mobx-react';
import SelectTeam from '../../components/LeftSideBar/SelectTeam/SelectTeam';

type Props = {};

const CreateTeam = (props: Props) => {
  const appState = useAppState();

  const [teamName, setTeamName] = useState<string>('');
  const [section, setsection] = useState<string>();
  const [typeOfTeam, setTypeOfTeam] = useState<TypeOfTeam>();
  const [addTeamModal, setAddTeamModal] = useState<boolean>(false);
  const [updateTeamModal, setUpdateTeamModal] = useState<boolean>(false);
  const [deleteTeamModal, setDeleteTeamModal] = useState<boolean>(false);

  const currentTeam = appState.myTeams?.find(
    (m) => m._id === appState.activeTeamId,
  );

  const handleSubmit = async () => {
    if (!teamName || teamName === '') {
      notification.warning({ message: 'יש להזין שם צוות' });
      return;
    }
    if (!section || section === '') {
      notification.warning({ message: 'יש להזין אזור' });
      return;
    }
    if (!typeOfTeam || typeOfTeam === undefined) {
      notification.warning({ message: 'הכנס תחום עיסוק של הצוות' });
      return;
    }

    const newTeam: Team = {
      _id: new mongoose.Types.ObjectId().toString(),
      name: teamName,
      members: [],
      display: {
        date: new Date(),
        active: true,
      },
      permitTaskAssign: false,
      type: typeOfTeam,
      section: section,
      isVisibleValue: false,
    };

    const data = await appState.createTeam(newTeam);
    if (data === 400) {
      notification.error({
        message: 'שם הצוות כבר קיים',
      });
    } else if (data === 200) {
      notification.success({
        message: 'הצוות נוסף בהצלחה',
      });
    } else {
      notification.error({
        message: 'ישנה בעיה ביצירת הצוות',
      });
    }
    setTeamName('');
    setsection('');
    setTypeOfTeam(undefined);
    setAddTeamModal(false);
  };

  const handleEditTeam = async (event) => {
    if (!teamName || teamName === '') {
      notification.warning({ message: 'יש להזין שם צוות' });
      return;
    }
    if (!section || section === '') {
      notification.warning({ message: 'יש להזין אזור' });
      return;
    }
    if (!typeOfTeam || typeOfTeam === undefined) {
      notification.warning({ message: 'הכנס תחום עיסוק של הצוות' });
      return;
    }

    if (appState.activeTeamId) {
      const newTeam = {
        _id: appState.activeTeamId,
        name: teamName,

        type: typeOfTeam,
        section: section,
      };
      const data = await appState.updateTeam(newTeam, appState.activeTeamId);
      if (data === 400) {
        notification.error({
          message: 'יש בעיה בעידכון',
        });
      } else if (data === 200) {
        notification.success({
          message: 'הצוות עודכן בהצלחה',
        });
      } else {
        notification.error({
          message: 'ישנה בעיה בעידכון הצוות',
        });
      }
    }

    setTeamName('');
    setsection('');
    setTypeOfTeam(undefined);
    setUpdateTeamModal(false);
  };

  const handleDeleteTeam = async (event) => {
    if (appState.activeTeamId) {
      const data = await appState.deleteTeam(appState.activeTeamId);
    }
    setDeleteTeamModal(false);
  };

  return (
    <div className={style['department-wrap']}>
      <div className={style['department-top']}>
        <SelectTeam />
        <Tooltip color="gray" title="עריכת צוות">
          <Button
            style={{ backgroundColor: 'rgb(238, 221, 167)' }}
            shape="circle"
            size="large"
            onClick={() => {
              setTeamName(
                currentTeam?.name !== undefined ? currentTeam.name : '',
              );
              setsection(
                currentTeam?.section !== undefined ? currentTeam.section : '',
              );
              setTypeOfTeam(
                currentTeam?.type !== undefined ? currentTeam.type : undefined,
              );
              setUpdateTeamModal(true);
            }}
          >
            <EditOutlined style={{ color: 'white', fontSize: '1.5rem' }} />
          </Button>
        </Tooltip>
        <Tooltip color="gray" title="מחיקת מחלקה">
          <Button
            style={{ backgroundColor: 'rgb(243, 142, 142)' }}
            shape="circle"
            size="large"
            onClick={() => {
              setDeleteTeamModal(true);
            }}
          >
            <CloseOutlined style={{ color: 'white', fontSize: '1.5rem' }} />
          </Button>
        </Tooltip>
        <Tooltip color="gray" title="הוספת צוות">
          <Button
            style={{ backgroundColor: 'rgb(167, 202, 238)' }}
            shape="circle"
            size="large"
            onClick={() => {
              setAddTeamModal(true);
            }}
          >
            <PlusOutlined style={{ color: 'white', fontSize: '1.5rem' }} />
          </Button>
        </Tooltip>
      </div>
      <div
        style={{
          width: '82.5%',
          margin: '0 auto',
          fontSize: 'large',
          fontWeight: 'bolder',
        }}
      >
        שם הצוות:
      </div>
      <div
        style={{
          width: '82.5%',
          margin: '0 auto',
          marginTop: '1vh',
        }}
      >
        {appState.myTeams?.find((m) => m._id === appState.activeTeamId)?.name}
      </div>
      <div
        style={{
          width: '82.5%',
          margin: '0 auto',
          fontSize: 'large',
          fontWeight: 'bolder',
          marginTop: '2vh',
        }}
      >
        אזור:
      </div>
      <div
        style={{
          width: '82.5%',
          margin: '0 auto',
          marginTop: '1vh',
        }}
      >
        {appState.myTeams?.find((m) => m._id === appState.activeTeamId)?.section}
      </div>
      <div
        style={{
          width: '82.5%',
          margin: '0 auto',
          fontSize: 'large',
          fontWeight: 'bolder',
          marginTop: '2vh',
        }}
      >
        תחום עיסוק:
      </div>
      <div
        style={{
          width: '82.5%',
          margin: '0 auto',
          marginTop: '1vh',
        }}
      >
        {appState.myTeams?.find((m) => m._id === appState.activeTeamId)?.type}
      </div>
      <Modal
        open={addTeamModal || updateTeamModal}
        onOk={addTeamModal ? handleSubmit : handleEditTeam}
        onCancel={() => {
          setTeamName('');
          setsection('');
          setTypeOfTeam(undefined);
          setAddTeamModal(false);
          setUpdateTeamModal(false);
        }}
        okText={addTeamModal ? 'צור צוות' : 'עדכן צוות'}
        cancelText="בטל"
        style={{ direction: 'rtl', marginTop: '7vh' }}
        width={700}
      >
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <Form
            style={{
              display: 'flex',
              flexDirection: 'column',
              marginTop: '2vh',
              borderRadius: '15px',
              backgroundColor: 'rgb(209 209 238 / 36%)',
              boxShadow: '0 7px 10px rgba(0, 0, 0, 0.2)',
              padding: '1rem',
            }}
          >
            <Form.Item label="שם הצוות">
              <Input
                style={{
                  backgroundColor: 'rgb(221, 233, 248)',
                  color: 'rgb(62, 62, 62)',
                  fontSize: '1em',
                  fontWeight: 'bold',
                  width: '15vw',
                }}
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
              />
            </Form.Item>
            <Form.Item>
              <Select
                placeholder="אזור"
                dropdownStyle={{ minWidth: '4vw' }}
                style={{ width: '100%' }}
                value={section}
                onChange={(values: string) => setsection(values)}
                direction="rtl"
              >
                {['אזור 1', 'אזור 2', 'אזור 3', 'אזור 4', 'אזור 5', 'אזור 6', 'אזור 7', 'אזור ראשי', 'אחר'].map(
                  (option) => (
                    <Select.Option key={option} value={option}>
                      {option}
                    </Select.Option>
                  ),
                )}
              </Select>
            </Form.Item>
            <Form.Item>
              <Select
                placeholder="תחום עיסוק"
                dropdownStyle={{ minWidth: '4vw' }}
                style={{ width: '100%' }}
                value={typeOfTeam}
                onChange={(values: TypeOfTeam) => setTypeOfTeam(values)}
                direction="rtl"
              >
                {[
                  'web',
                  'סוג 1',
                  'סוג 2',
                  'סוג 3',
                  'סוג 4',
                  'סוג 5',
                  'סוג 6',
                  'סוג 7',
                ].map((option) => (
                  <Select.Option key={option} value={option}>
                    {option}
                  </Select.Option>
                ))}
              </Select>
            </Form.Item>
          </Form>
        </div>
      </Modal>

      <Modal
        open={deleteTeamModal}
        onOk={handleDeleteTeam}
        onCancel={() => setDeleteTeamModal(false)}
        okText="כן"
        cancelText="בטל"
        style={{ direction: 'rtl', marginTop: '7vh' }}
        width={600}
      >
        <div>האם אתה בטוח שברצונך למחוק את הצוות?</div>
      </Modal>
      <div
        style={{
          // marginTop: '3vh',
          // margin: '0',
          overflow: 'hidden',
          display: 'flex',
          justifyContent: 'flex-start',
          height: '49vh',
          overflowY: 'auto',
          overflowX: 'hidden',
          marginLeft: '2vw',
        }}
      >
        <UsersScreen isAdmin={true} team={appState.activeTeamId} />
      </div>
    </div>
  );
};

export default observer(CreateTeam);
