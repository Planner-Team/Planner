import React, { useState } from 'react';
import styles from '../../components/Layout/Header/MainHeader.module.css';
import AdminSetting from './AdminSetting';
import CreateTeam from './CreateTeam';
import { Menu } from 'antd';
import RequestsRegister from './RequestsRegister';
import { observer } from 'mobx-react';
import DepartmentManagement from './DepartmentManagement';
import ShiftSectionManagement from './ShiftSectionManagement';
type Props = {};

const AdminPage = observer((props: Props) => {
  const [typeAction, setTypeAction] = useState<
    | 'createTeam'
    // | 'adminSetting'
    | 'requestsRegister'
    | 'departmentManagement'
    | 'shiftSectionManagement'
  >('createTeam');

  return (
    <div className={styles['modalOfAdmin']}>
      <Menu
        style={{
          direction: 'rtl',
          backgroundColor: 'transparent',
          borderBottom: 'none',
        }}
        direction="rtl"
        onClick={(value) => {
          setTypeAction(
            value.key as
              | 'createTeam'
              // | 'adminSetting'
              | 'requestsRegister'
              | 'departmentManagement'
              | 'shiftSectionManagement',
          );
        }}
        selectedKeys={[typeAction]}
        mode="horizontal"
      >
        {/* <Menu.Item
          style={{ fontSize: 22, fontWeight: 'bold' }}
          key="adminSetting"
        >
          הגדרות אדמין
        </Menu.Item> */}
        <Menu.Item
          style={{ fontSize: 22, fontWeight: 'bold' }}
          key="createTeam"
        >
          יצירת צוות
        </Menu.Item>
        <Menu.Item
          style={{ fontSize: 22, fontWeight: 'bold' }}
          key="requestsRegister"
        >
          בקשות הצטרפות
        </Menu.Item>
        <Menu.Item
          style={{ fontSize: 22, fontWeight: 'bold' }}
          key="departmentManagement"
        >
          ניהול מחלקות
        </Menu.Item>
        <Menu.Item
          style={{ fontSize: 22, fontWeight: 'bold' }}
          key="shiftSectionManagement"
        >
          משמרות לאזורים
        </Menu.Item>
      </Menu>
      {/* {typeAction === 'adminSetting' && <AdminSetting />} */}
      {typeAction === 'createTeam' && <CreateTeam />}
      {typeAction === 'requestsRegister' && <RequestsRegister />}
      {typeAction === 'departmentManagement' && <DepartmentManagement />}
      {typeAction === 'shiftSectionManagement' && <ShiftSectionManagement />}
    </div>
  );
});

export default AdminPage;
