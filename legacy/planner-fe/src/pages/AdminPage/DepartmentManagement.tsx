import React, { useEffect, useState } from 'react';
import style from './adminPage.module.css';
import {
  Button,
  ColorPicker,
  Input,
  Modal,
  notification,
  Select,
  Table,
  Tooltip,
} from 'antd';
import { observer } from 'mobx-react';
import { useAppState } from '../../state/appState';
import { CloseOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import { createDepartment, deleteDepartment } from '../../services/apiService';

const { Option } = Select;

const columns = [
  {
    title: 'שם הצוות',
    dataIndex: 'name',
    key: 'name',
  },
  {
    title: 'אזור',
    dataIndex: 'section',
    key: 'section',
  },
  {
    title: 'מספר עובדים',
    dataIndex: 'workersNumber',
    key: 'workersNumber',
  },
];

const DepartmentManagement = observer(() => {
  const appState = useAppState();

  const [options, setOptions] = useState<string[]>([]);
  const [value, setValue] = useState<string>('');
  const [tableData, setTableData] = useState<
    {
      key: string;
      name: string;
      workersNumber: number;
      section: string;
    }[]
  >([]);
  const [openModal, setOpenModal] = useState<boolean>(false);
  const [deleteModal, setDeleteModal] = useState<boolean>(false);
  const [departmentForm, setDepartmentForm] = useState<{
    name: string;
    section: string;
    subject: string;
    teams: string[];
    color: string;
  }>({
    name: '',
    section: '',
    subject: '',
    teams: [],
    color: '',
  });
  const [orgorEdit, setorgorEdit] = useState<string | null>(null);

  useEffect(() => {
    appState.fetchAllDepartments();
  }, []);

  useEffect(() => {
    setOptions(appState.allDepartments.map((department) => department.name));
    setValue(appState.allDepartments.map((department) => department.name)[0]);
  }, [appState.allDepartments]);

  useEffect(() => {
    const tableData = appState.allDepartments
      .filter((m) => m.name === value)
      .flatMap((m) => m.teams)
      .map((t) => ({
        key: t._id,
        name: t.name,
        section: 'אזור ראשי',
        workersNumber: t.members.length,
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
    setTableData(tableData);
  }, [value]);

  const handleChange = (value: string) => {
    setValue(value);
  };

  const handleClose = () => {
    setOpenModal(false);
    setDepartmentForm({ name: '', section: '', subject: '', teams: [], color: '' });
    setorgorEdit(null);
  };

  const handleSave = async () => {
    if (
      departmentForm.name.trim().length < 2 ||
      departmentForm.subject.trim().length < 2
    ) {
      notification.error({
        key: `key ${new Date()}`,
        message: 'חסרים פרטים!',
        style: { direction: 'rtl' },
        duration: 3,
      });
    } else {
      try {
        await createDepartment(
          {
            ...departmentForm,
            teams: departmentForm.teams
              .map((teamName) => {
                const team = appState.myTeams.find((t) => t.name === teamName);
                return team ? team._id : null;
              })
              .filter((id) => id !== null) as string[],
            users: [],
          },
          orgorEdit,
        );

        appState.fetchAllDepartments();
        if (orgorEdit) {
          notification.success({
            key: `key ${new Date()}`,
            message: 'מחלקה עודכנה בהצלחה!',
            style: { direction: 'rtl' },
            duration: 3,
          });
        } else {
          notification.success({
            key: `key ${new Date()}`,
            message: 'מחלקה התווספה בהצלחה!',
            style: { direction: 'rtl' },
            duration: 3,
          });
        }
        setOpenModal(false);
        setDepartmentForm({
          name: '',
          section: '',
          subject: '',
          teams: [],
          color: '',
        });
        setorgorEdit(null);
      } catch (error) {
        notification.error({
          key: `key ${new Date()}`,
          message: 'שגיאה',
          style: { direction: 'rtl' },
          duration: 3,
        });
      }
    }
  };

  const handleDelete = async () => {
    const id = appState.allDepartments
      .find((m) => m.name === value)
      ?._id.toString();
    try {
      await deleteDepartment(id!);
      appState.fetchAllDepartments();
      notification.success({
        key: `key ${new Date()}`,
        message: 'מחלקה נמחקה בהצלחה!',
        style: { direction: 'rtl' },
        duration: 3,
      });
    } catch (error) {
      console.log(error);
    }
    setDeleteModal(false);
  };

  return (
    <div className={style['department-wrap']}>
      <div className={style['department-top']}>
        <Select
          value={value}
          style={{ width: 200, direction: 'rtl' }}
          onChange={handleChange}
        >
          {options.length > 0 &&
            options.map((item) => (
              <Option style={{ direction: 'rtl' }} value={item}>
                {item}
              </Option>
            ))}
        </Select>
        <Tooltip color="gray" title="עריכת מחלקה">
          <Button
            style={{ backgroundColor: 'rgb(238, 221, 167)' }}
            shape="circle"
            size="large"
            onClick={() => {
              const mol = appState.allDepartments.find((m) => m.name === value);
              if (mol) {
                setorgorEdit(mol._id);
                setDepartmentForm({
                  name: mol.name,
                  section: mol.section,
                  subject: mol.subject,
                  teams: mol.teams.map((t) => t.name),
                  color: mol.color,
                });
                setOpenModal(true);
              }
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
            onClick={() => setDeleteModal(true)}
          >
            <CloseOutlined style={{ color: 'white', fontSize: '1.5rem' }} />
          </Button>
        </Tooltip>
        <Tooltip color="gray" title="הוספת מחלקה">
          <Button
            style={{ backgroundColor: 'rgb(167, 202, 238)' }}
            shape="circle"
            size="large"
            onClick={() => setOpenModal(true)}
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
        שם :
      </div>
      <div
        style={{
          width: '82.5%',
          margin: '0 auto',
          marginTop: '1vh',
        }}
      >
        {appState.allDepartments.find((m) => m.name === value)?.name}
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
      </div>
      <div
        style={{
          width: '82.5%',
          margin: '0 auto',
          marginTop: '1vh',
        }}
      >
        {appState.allDepartments.find((m) => m.name === value)?.subject}{' '}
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
        צוותי :
      </div>
      <div>
        <Table
          columns={columns}
          dataSource={tableData}
          style={{
            width: '75vw',
            maxHeight: '50vh',
            margin: '0 auto',
            marginTop: '2vh',
            overflowY: 'auto',
          }}
          pagination={false}
        />
      </div>
      <Modal
        open={openModal}
        onOk={handleSave}
        onCancel={handleClose}
        okText="שמור"
        cancelText="בטל"
        style={{ direction: 'rtl', marginTop: '7vh' }}
        width={700}
      >
        <div className={style['department-form']}>
          <div className={style['department-wrapLine']}>
            <div className={style['department-headLine']}>שם מחלקה</div>
            <div className={style['department-input']}>
              <Input
                value={departmentForm.name}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setDepartmentForm((prev) => ({ ...prev, name: e.target.value }))
                }
              />
              <ColorPicker
                value={departmentForm.color}
                onChange={(value, hex) =>
                  setDepartmentForm((prev) => ({ ...prev, color: hex }))
                }
              />
            </div>
          </div>
          <div className={style.textContainer}>
            <div className={style['department-headLine']}>אזור</div>
            <div className={style['department-input']}>
              <Select
                dropdownStyle={{ minWidth: '4vw' }}
                style={{ width: '100%' }}
                value={departmentForm.section}
                onChange={(values: string) =>
                  setDepartmentForm((prev) => ({
                    ...prev,
                    section: values,
                  }))
                }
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
            </div>
          </div>
          <div className={style['department-wrapLine']}>
            <div
              style={{ marginTop: '1vh' }}
              className={style['department-headLine']}
            >
            </div>
            <div className={style['department-input']}>
              <Input
                value={departmentForm.subject}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                  setDepartmentForm((prev) => ({
                    ...prev,
                    subject: e.target.value,
                  }))
                }
              />
            </div>
          </div>
          <div className={style['department-wrapLine']}>
            <div className={style['department-headLine']}>צוותי מחלקה</div>
            <div className={style['department-input']}>
              <Select
                style={{ width: '100%', direction: 'rtl' }}
                value={departmentForm.teams}
                onChange={(values: string[]) => {
                  setDepartmentForm((prev) => ({
                    ...prev,
                    teams: values,
                  }));
                }}
                mode="multiple"
              >
                {appState.myTeams
                  .filter(
                    (team) =>
                      !appState.allDepartments.some((department) =>
                        department.teams.some((t) => t.name === team.name),
                      ),
                  )
                  .map((item) => (
                    <Option style={{ direction: 'rtl' }} value={item.name}>
                      {item.name}
                    </Option>
                  ))}
              </Select>
            </div>
          </div>
        </div>
      </Modal>
      <Modal
        open={deleteModal}
        onOk={handleDelete}
        onCancel={() => setDeleteModal(false)}
        okText="כן"
        cancelText="בטל"
        style={{ direction: 'rtl', marginTop: '7vh' }}
        width={600}
      >
        <div>האם אתה בטוח שברצונך למחוק את ?</div>
      </Modal>
    </div>
  );
});

export default DepartmentManagement;
