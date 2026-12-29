import {
  Button,
  ConfigProvider,
  Input,
  Modal,
  Space,
  Switch,
  Table,
  Tag,
  Tooltip,
  Select,
  notification,
  Badge,
} from 'antd';
import { useEffect, useRef, useState } from 'react';
import style from './UserTable.module.css';
import { SearchOutlined, EditOutlined } from '@ant-design/icons';
import { ReactComponent as Archive } from '../../../media/Definitions/archive-outline.svg';
import { ReactComponent as ToonCallIcon } from '../../../media/accessibility.svg';
import { ReactComponent as OutOfonCallIcom } from '../../../media/id-card-outline.svg';
import { ReactComponent as Trash } from '../../../media/Definitions/cil-trash.svg';
import { User } from '../../../utils/types';
import getUserDataForTeam from '../../../utils/archiveState';
import { observer } from 'mobx-react';
import { useAppState } from '../../../state/appState';
import DatePicker, { DateObject } from 'react-multi-date-picker';
import dayjs from 'dayjs';
import './index.css';
import compareDates from '../../../utils/areEqual';
import gregorian_he from './gregorian_he';

const { Option } = Select;

type VacanceCategory = {
  label?: string;
  intervalWeeks: string;
  groupIndex: number;
  vacationType: string;
  type?: number;
};
const formatDate = (date: Date) => {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${day}/${month}`;
};
const employeeCategories: VacanceCategory[] = [
  {
    label: 'מחזור 3 שבועות א סגירה קרובה',
    intervalWeeks: 'onceEveryThreeWeeks',
    groupIndex: 0,
    vacationType: 'threeDays',
  },
  {
    label: 'מחזור 3 שבועות ב סגירה קרובה',
    intervalWeeks: 'onceEveryThreeWeeks',
    groupIndex: 1,
    vacationType: 'threeDays',
  },
  {
    label: 'מחזור 3 שבועות ג סגירה קרובה',
    intervalWeeks: 'onceEveryThreeWeeks',
    groupIndex: 2,
    vacationType: 'threeDays',
  },
  {
    label: 'מחזור 11/3 א סגירה קרובה:',
    intervalWeeks: 'onceEveryTwoWeeks',
    groupIndex: 0,
    vacationType: 'threeDays',
  },
  {
    label: 'מחזור 11/3 ב סגירה קרובה:',
    intervalWeeks: 'onceEveryTwoWeeks',
    groupIndex: 1,
    vacationType: 'threeDays',
  },
  {
    label: 'מחזור 10/4 א (רביעי עד ראשון) סגירה קרובה:',
    intervalWeeks: 'onceEveryTwoWeeks',
    groupIndex: 0,
    vacationType: 'fourDays',
    type: 1,
  },
  {
    label: 'מחזור 10/4 ב (רביעי עד ראשון) סגירה קרובה:',
    intervalWeeks: 'onceEveryTwoWeeks',
    groupIndex: 1,
    vacationType: 'fourDays',
    type: 1,
  },
  {
    label: 'מחזור 10/4 א (חמישי עד שני) סגירה קרובה:',
    intervalWeeks: 'onceEveryTwoWeeks',
    groupIndex: 0,
    vacationType: 'fourDays',
    type: 2,
  },
  {
    label: 'מחזור 10/4 ב (חמישי עד שני) סגירה קרובה :',
    intervalWeeks: 'onceEveryTwoWeeks',
    groupIndex: 1,
    vacationType: 'fourDays',
    type: 2,
  },
  {
    label: 'מסלול שבועי:',
    intervalWeeks: 'everyweeks',
    groupIndex: 0,
    vacationType: 'threeDays',
  },
];
const startOfWeek = new DateObject().toFirstOfWeek()
const getNextWeekendDate = (user: VacanceCategory): string => {
  const intervalDays = user.intervalWeeks === 'onceEveryThreeWeeks' ? 21 : 14;
  const groupOffset =
    user.groupIndex *
    (intervalDays / (user.intervalWeeks === 'onceEveryThreeWeeks' ? 3 : 2));

  const start =
    user.intervalWeeks !== 'onceEveryTwoWeeks'
      ? dayjs('2024-09-07')
      : dayjs('2024-09-14');

  let nextWorkingWeekend = start.add(groupOffset, 'day');

  const today = dayjs();

  while (nextWorkingWeekend.isBefore(today)) {
    nextWorkingWeekend = nextWorkingWeekend.add(intervalDays, 'day');
  }
  return nextWorkingWeekend.format('YYYY-MM-DD');
};

const generateTextVacationCollumn = (record: any) => {
  let type: string = '';

  switch (record.vacationGroup) {
    case 'onceEveryThreeWeeks':
      type = 'מחזור 3 שבועות';
      break;
    case 'onceEveryTwoWeeks':
      if (record.vacationType === 'threeDays') {
        type = 'מחזור 11/3';
      } else {
        type = 'מחזור 10/4';
      }
      break;
    case 'everyweeks':
      type = 'מסלול שבועי';
      break;
    default:
      console.log('Invalid type');
  }

  if (record.vacationGroupIndex === 0) {
    type = type + ' א';
  } else if (record.vacationGroupIndex === 1) {
    type = type + ' ב';
  } else {
    type = type + ' ג';
  }
  return type;
};

const formatConsecutiveDates = (dates: string[]) => {
  if (!dates || dates.length === 0) return '';

  const sortedDates = [...dates].sort(
    (a, b) => new Date(a).getTime() - new Date(b).getTime()
  );
  const groups: { start: string; end: string }[] = [];

  let groupStart = sortedDates[0];
  let groupEnd = sortedDates[0];

  for (let i = 1; i < sortedDates.length; i++) {
    const current = new Date(sortedDates[i]);
    const prev = new Date(groupEnd);

    const diffDays = Math.round(
      (current.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24)
    );

    if (diffDays === 1) {
      groupEnd = sortedDates[i];
    } else {
      groups.push({ start: groupStart, end: groupEnd });
      groupStart = sortedDates[i];
      groupEnd = sortedDates[i];
    }
  }

  groups.push({ start: groupStart, end: groupEnd });

  return groups
    .map((g) => {
      if (g.start === g.end) {
        return formatDate(new Date(g.start));
      }
      return `${formatDate(new Date(g.start))} - ${formatDate(new Date(g.end))}`;
    })
    .join(', ');
};

const convertRoleToHE = (role: string): string => {
  switch (role) {
    case 'readonly':
      return 'חבר צוות';
    case 'admin':
      return 'אדמין';
    case 'teamLead':
      return 'ראש צוות';
    case 'departmentLead':
      return 'ראש מחלקה';
    case 'readonlyLead':
      return 'צופה ראשי';
    case 'taskAssigner':
      return 'משבץ מטלות';
    default:
      return '';
  }
};

type Props = {
  setNewUser: any;
  newUser: User | null;
  editId: string | null;
  setEditIdID: (value: string | null) => void;
  isonCall: boolean;
  isManager?: boolean;
  handleAddUser: () => void;
  isAdmin: boolean;
  showTableArchive: boolean;
  setShowTableArchive: (value: boolean) => void;
  scroll: boolean;
  setScroll: (value: boolean) => void;
};

const UserTable = observer((props: Props) => {
  const appState = useAppState();
  const [editName, setEditedName] = useState('');
  const [editUserName, setEditedUserName] = useState('');
  const [workId, setworkId] = useState('');
  const [profession, setProfession] = useState<string | undefined>(undefined);
  const [section, setsection] = useState<string | undefined>(undefined);
  const [selectedDates, setSelectedDates] = useState<DateObject[]>([]);
  const [role, setRole] = useState(
    props.newUser?.isManager ? 'departmentLead' : 'readonly',
  );
  const [vacationInfo, setVacationInfo] = useState<VacanceCategory>({
    intervalWeeks: 'everyweeks',
    vacationType: 'threeDays',
    groupIndex: 0,
  });
  const tableRef = useRef<HTMLDivElement>(null);
  const [switchValue, setSwitchValue] = useState(true);
  const [visibleModalOfDelete, setVisibleModalOfDelete] = useState(false);
  const [visibleModalOfEdit, setVisibleModalOfEdit] = useState(false);
  const [idToDelete, setIdTodelete] = useState('');
  const [editMode, setEditMode] = useState<boolean>(false);
  const [options, setOptions] = useState<
    { label: string; value: VacanceCategory }[]
  >([])

  useEffect(() => {
    const generatedOptions = employeeCategories.map((category) => ({
      label: `${category.label} ${getNextWeekendDate(category)}`,
      value: category,
    }));
    setOptions(generatedOptions);
  }, []);
  useEffect(() => {
    if (editMode) {
      handleEditMode(null, false);
      notification.open({
        message: '',
        description: 'העריכה בוטלה בגלל מעבר בין טאבים',
        placement: 'top',
        duration: 3,
        icon: null,
        style: {
          textAlign: 'center',
          borderRadius: '10px',
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
        },
      });
    }
  }, [props.isonCall, props.isManager]);


  const isDisabled = (date: DateObject, record: any) => {
    return record.activeDates?.some((activeDate) => {
      return (
        activeDate.team !== appState.activeTeamId &&
        activeDate.date?.some((disableDate) => {
          return compareDates(
            new Date(disableDate),
            new Date(date.year, date.month.number - 1, date.day),
          );
        })
      );
    });
  };

  const isDone = (date: DateObject, record: any) => {
    return record.activeDates?.some((activeDate) => {
      return (
        activeDate.team === appState.activeTeamId &&
        activeDate.date?.some((disableDate) => {
          return compareDates(
            new Date(disableDate),
            new Date(date.year, date.month.number - 1, date.day),
          );
        }) &&
        new Date(date.year, date.month.number - 1, date.day).getTime() <
        new Date().getTime()
      );
    });
  };



  const openNotification = (message: string, typeMessage: any) => {
    notification.open({
      type: typeMessage,
      message: '',
      description: message,
      duration: 3,
      style: { direction: 'rtl' },
    });
  };

  const handleSearch = (_: any, confirm: any) => {
    confirm();
  };

  const handleReset = (clearFilters: any) => {
    clearFilters();
  };

  const onDelete = async (id: any) => {
    appState.activeTeamUsers = appState.activeTeamUsers.filter(
      (user) => user._id !== id,
    );
    appState.deleteUser(id);
    setVisibleModalOfDelete(false);
  };

  const toArchive = async (record: any, reconstruction: boolean) => {
    const updatedRecord = {
      ...record,
      archive:
        record.archive.filter((arch) => arch.team !== appState.activeTeamId) ??
        [],
    };
    updatedRecord.archive.push({
      state: reconstruction,
      team: appState.activeTeamId,
    });
    const res = await appState.updateUser(
      updatedRecord,
      appState.activeTeamId ?? '',
      updatedRecord._id,
    );
    openNotification(res.msg, res.code !== 200 ? 'error' : 'success');
  };

  const handleonCallInAndOut = async (record: any) => {
    const user = appState.activeTeamUsers.find((user) => user._id == record);
    if (user !== undefined) {
      user.isonCall = !user.isonCall;

      if (user.isonCall) {
        user.active = true;
        user.role = 'readonly';
      }

      const res = await appState.updateUser(
        user,
        appState.activeTeamId ?? '',
        record,
      );
      openNotification(res.msg, res.code !== 200 ? 'error' : 'success');
    }
  };





  let columns: any[] = [
    {
      title: <div style={{ fontWeight: 400 }}>שם מלא</div>,
      dataIndex: 'name',
      width: '12vw',
      key: 'name',
      sorter: (a: any, b: any) => a.name.localeCompare(b.name),
      filterDropdown: ({
        setSelectedKeys,
        selectedKeys,
        confirm,
        clearFilters,
      }: {
        setSelectedKeys: (selectedKeys: string[]) => void;
        selectedKeys: string[];
        confirm: () => void;
        clearFilters: () => void;
      }) => (
        <div style={{ padding: 8, direction: 'rtl' }}>
          <Input
            placeholder={'חפש לפי שם : '}
            value={selectedKeys[0]}
            onChange={(e) =>
              setSelectedKeys(e.target.value ? [e.target.value] : [])
            }
            onPressEnter={() => handleSearch(selectedKeys, confirm)}
            style={{ width: 188, marginBottom: 8, display: 'block' }}
          />
          <Space>
            <Button
              onClick={() => handleReset(clearFilters)}
              size="small"
              style={{ width: 90 }}
            >
              נקה
            </Button>
            <Button
              type="primary"
              onClick={() => handleSearch(selectedKeys, confirm)}
              size="small"
              style={{ width: 90, backgroundColor: "#1fb0b0" }}
            > אישור</Button>

          </Space>
        </div>
      ),
      filterIcon: (filtered: boolean) => (
        <span style={{ color: filtered ? 'var(--selected)' : undefined }}>
          <SearchOutlined style={{ color: '#26bfbf', fontSize: 20 }} />
        </span>
      ),
      onFilter: (value: string, record: any) =>
        record.name.includes(value),

      render: (text: string, record: any) =>
        record._id === props.editId ? (
          <div className={style.textContainer}>
            <Input
              type="text"
              placeholder={
                record._id === props.newUser?._id ? ' שם מלא :' : text
              }
              defaultValue={record._id === props.newUser?._id ? '' : text}
              onChange={(e) => setEditedName(e.target.value)}
            />
          </div>
        ) : (
          <div className={style.nameInputWrapper}>
            <span className={style.text}>
              {text.length > 26 ? (
                <Tooltip
                  title={
                    <div style={{ direction: 'rtl', textAlign: 'right' }}>
                      {text}
                    </div>
                  }
                  placement="top"
                >
                  {text.trim().length > 26 ? text.slice(0, 25) + '...' : text}
                </Tooltip>
              ) : (
                text
              )}
            </span>
          </div>
        ),
    },
    {
      title: <div style={{ fontWeight: '400' }}>שם משתמש</div>,
      dataIndex: 'username',
      key: 'username',
      width: '12vw',
      sorter: (a: any, b: any) =>
        a.username
          .substring(4)
          .toLowerCase()
          .localeCompare(b.username.substring(4).toLowerCase()),
      render: (text: string, record: any) =>
        record._id === props.editId ? (
          <div className={style.textContainer}>
            <Input
              type="text"
              placeholder={
                record._id === props.newUser?._id ? 'שם משתמש :' : text
              }
              defaultValue={record._id === props.newUser?._id ? '' : text}
              onChange={(e) => setEditedUserName(e.target.value)}
            />
          </div>
        ) : (
          <div className={style.textContainer}>
            <span className={style.text}>
              {text.length > 23 ? (
                <Tooltip
                  title={
                    <div style={{ direction: 'rtl', textAlign: 'right' }}>
                      {text}
                    </div>
                  }
                  placement="top"
                >
                  {text.trim().length > 23 ? text.slice(0, 22) + '...' : text}
                </Tooltip>
              ) : (
                text
              )}
            </span>
          </div>
        ),
    },
    {
      title: <div style={{ fontWeight: 400 }}>מספר </div>,
      dataIndex: 'workId',
      key: 'workId',
      width: '7vw',
      filterDropdown: ({
        setSelectedKeys,
        selectedKeys,
        confirm,
        clearFilters,
      }: {
        setSelectedKeys: (selectedKeys: string[]) => void;
        selectedKeys: string[];
        confirm: () => void;
        clearFilters: () => void;
      }) => (
        <div style={{ padding: 8, direction: 'rtl' }}>
          <Input
            placeholder={' לפי מספר  : '}
            value={selectedKeys[0]}
            onChange={(e) =>
              setSelectedKeys(e.target.value ? [e.target.value] : [])
            }
            onPressEnter={() => handleSearch(selectedKeys, confirm)}
            style={{ width: 188, marginBottom: 8, display: 'block' }}
          />
          <Space>
            <Button
              onClick={() => handleReset(clearFilters)}
              size="small"
              style={{ width: 90 }}
            >
              נקה
            </Button>
            <Button
              type="primary"
              onClick={() => handleSearch(selectedKeys, confirm)}
              size="small"
              style={{ width: 90, backgroundColor: "#1fb0b0" }}
            > אישור</Button>

          </Space>
        </div>
      ),
      filterIcon: (filtered: boolean) => (
        <span style={{ color: filtered ? 'var(--selected)' : undefined }}>
          <SearchOutlined style={{ color: '#26bfbf', fontSize: 20 }} />
        </span>
      ),
      onFilter: (value: string, record: any) =>
        record.workId.includes(value),

      render: (text: string, record: any) =>
        record._id === props.editId ? (
          <div className={style.textContainer}>
            <Input
              placeholder={
                record._id === props.newUser?._id ? ' מספר  :' : text
              }
              defaultValue={record._id === props.newUser?._id ? '' : text}
              onChange={(e) => {
                const value = e.target.value.replace(/[^0-9]/g, '');
                setworkId(value);
              }}
              onKeyPress={(e) => {
                if (!/[0-9]/.test(e.key)) {
                  e.preventDefault();
                }
              }}
            />
          </div>
        ) : (
          <div className={style.textContainer}>
            <span className={style.text}>{text}</span>
          </div>
        ),
    },
    {
      title: <div style={{ fontWeight: 400 }}>תפקיד</div>,
      dataIndex: 'profession',
      key: 'profession',
      width: '10vw',
      sorter: (a: any, b: any) => a.profession.localeCompare(b.profession),
      render: (text: string, record: any) =>
        record._id === props.editId ? (
          <div className={style.textContainer}>
            <Select
              dropdownStyle={{ minWidth: '8vw' }}
              style={{ width: '100%' }}
              value={profession}
              onChange={(value) => {
                setProfession(value);
              }}
              placeholder="תפקיד"
              direction="rtl"
            >
              {[
                "מקצע 12",
                "מקצע 12",
                "מקצע 12",
                "מקצע 12",
                "מקצע 12",
                "מקצע 12",
                "מקצע 12",
                "מקצע 12",
                "מקצע 12",
                "מקצע 12",
                "מקצע 12",
                "מקצע 12",
                "מקצע 12",
                "מקצע 12",
                "מקצע 12",
                "מקצע 12",
                "מקצע 12",
                "מקצע 12",
                "מקצע 12",
                "מקצע 12",
                "מקצע 12",
                "מקצע 12",
                "מקצע 12",
                "מקצע 12",
                "מקצע 12",
                "מקצע 12",
                "מקצע 12",
              ].map((option) => (
                <Select.Option key={option} value={option}>
                  {option}
                </Select.Option>
              ))}
            </Select>
          </div>
        ) : (
          <div className={style.textContainer}>
            <span
              style={{
                fontWeight: 600,
                padding: '4px 12px',
                borderRadius: '999px',
                backgroundColor: '#f5f5f5',
                color: '#16655a',
                fontSize: '0.8rem',
              }}
            >
              {text}
            </span>
          </div>
        ),
    },
    {
      title: <div style={{ fontWeight: 400 }}>מקום</div>,
      dataIndex: 'section',
      key: 'section',
      width: '6vw',
      sorter: (a: any, b: any) => a.section.localeCompare(b.section),
      render: (text: string, record: any) =>
        record._id === props.editId ? (
          <div className={style.textContainer}>
            <Select
              dropdownStyle={{ minWidth: '4vw' }}
              style={{ width: '100%' }}
              value={section}
              onChange={(value) => {
                setsection(value);
              }}
              placeholder="אזור"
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
        ) : (
          <div className={style.textContainer}>
            <span style={{ fontWeight: 700 }}>{text}</span>
          </div>
        ),
    },
    {
      title: <div style={{ fontWeight: 400 }}>האם פעיל</div>,
      dataIndex: 'active',
      width: '5vw',
      key: 'active',
      sorter: (a: any, b: any) => a.active - b.active,
      render: (_: any, record: any) =>
        record._id === props.editId ? (
          <div className={style.swich}>
            <Switch
              defaultChecked={true}
              onChange={(e) => onChangeSwitchValueOfActive(e, record)}
              value={record.active}
              style={{
                background: !record.active ? '#rgb(159 238 203)' : '#rgb(75, 133, 107)',
                width: '40%',
              }}
            />
          </div>
        ) : (
          <Tag
            color={record.active ? '#dcfce7' : '#fee2e2'} style={{
              color: 'black',
              fontWeight: 700,
              borderRadius: '20px',
              padding: '2px 12px',
              margin: 0,
              fontSize: '11px',
              border: `1px solid ${record.active ? '#86efac' : '#fca5a5'}`,
            }}
          >
            {record.active ? 'פעיל' : 'לא פעיל'}
          </Tag>
        ),
    },
    {
      title: <div style={{ fontWeight: 400 }}>באיזה מסלול סגירות</div>,
      dataIndex: 'closedType',
      key: 'closedType',
      width: '14vw',
      sorter: (a: any, b: any) =>
        a.vacationGroup.localeCompare(b.vacationGroup),
      render: (text: string, record: any) => {
        const optionLabel = options.find(
          ({ value }) =>
            value.groupIndex === record.vacationGroupIndex &&
            value.intervalWeeks === record.vacationGroup &&
            value.vacationType === record.vacationType &&
            value.type === record.vacationTypeVersion,
        );
        return record._id === props.editId ? (
          <div className={style.textContainer}>
            <Select
              defaultValue={
                editMode ? generateTextVacationCollumn(record) : 'בחר מסלול'
              }
              value={JSON.stringify({
                intervalWeeks: vacationInfo.intervalWeeks,
                groupIndex: vacationInfo.groupIndex,
                vacationType: vacationInfo.vacationType,
                type: vacationInfo.type,
              })}
              placeholder="קטגוריית סגירה"
              style={{ width: '12vw', direction: 'rtl' }}
              dropdownStyle={{ direction: 'rtl', width: '20vw' }}
              onChange={(e) => {
                setVacationInfo(JSON.parse(e));
              }}
            >
              {options.map((option) => {
                const { label, ...objSansLabel } = option.value;
                return (
                  <Option
                    key={option.label}
                    value={JSON.stringify(objSansLabel)}
                  >
                    {option.label}
                  </Option>
                );
              })}
            </Select>
          </div>
        ) : (
          <Tooltip
            overlayStyle={{ direction: 'rtl' }}
            overlayInnerStyle={{ direction: 'rtl' }}
            title={optionLabel?.label}
          >
            <div className={style.textContainer}>
              <span style={{ fontWeight: 700 }}>
                {generateTextVacationCollumn(record)}
              </span>
            </div>
          </Tooltip>
        );
      },
    },

    {
      title: '',
      dataIndex: '',
      width: '12vw',
      key: '',
      render: (_: any, record: any) => {
        return (
          <div>
            {record._id === props.editId ? (
              <div className={style.actionBtn}>
                <Button
                  type="primary"
                  style={{ backgroundColor: '#26bfbf', borderColor: '#26bfbf' }}
                  onClick={() => {
                    saveChanges(record);
                  }}
                >
                  שמור
                </Button>
                <Button onClick={() => setVisibleModalOfEdit(true)}>
                  בטל{' '}
                </Button>
                <Modal
                  style={{ direction: 'rtl' }}
                  open={visibleModalOfEdit}
                  onCancel={() => setVisibleModalOfEdit(false)}
                  onOk={() => handleEditMode(record, false)}
                  okText="כן"
                  cancelText="בטל"
                >
                  <p>האם אתה בטוח שאתה רוצה להפסיק את העריכה ? </p>
                </Modal>

              </div>
            ) : (
              <div className={style.menuItems}>
                {!props.showTableArchive && (
                  <Tooltip trigger={'hover'} title="ערוך">
                    <Button
                      className={style.actionButton}
                      onClick={() => handleEditMode(record, true)}
                    >
                      <EditOutlined />
                    </Button>
                  </Tooltip>
                )}
                <div
                  className={
                    !props.isManager || appState.userInfo?.role !== 'teamLead'
                      ? style.editOptionContainer
                      : style.managerClass
                  }
                >


                  <Tooltip
                    title={
                      record.archive?.find(
                        (arch) => arch.team === appState.activeTeamId,
                      )?.state
                        ? 'שחזר'
                        : 'העבר לארכיון'
                    }
                  >
                    <Button
                      className={style.actionButton}
                      onClick={() =>
                        toArchive(
                          record,
                          record?.archive?.find(
                            (arch) => arch.team === appState.activeTeamId,
                          )?.state
                            ? false
                            : true,
                        )
                      }
                    >
                      <Archive />
                    </Button>
                  </Tooltip>
                  {!props.isManager && (
                    <Tooltip
                      title={
                        record.isonCall
                          ? 'להחזיר לעובד קבוע'
                          : 'להעביר לonCall'
                      }
                    >
                      <Button
                        className={style.actionButton}
                        onClick={() => handleonCallInAndOut(record._id)}
                      >
                        {record.isonCall ? (
                          <OutOfonCallIcom />
                        ) : (
                          <ToonCallIcon />
                        )}
                      </Button>
                    </Tooltip>
                  )}

                  {appState.userInfo?.role === 'admin' && (
                    <Tooltip title="מחיקת שורה">
                      <Button
                        className={style.actionButtonDelete}
                        onClick={() => {
                          setIdTodelete(record._id);
                          setVisibleModalOfDelete(true);
                        }}
                      >
                        <Trash />
                      </Button>
                    </Tooltip>
                  )}

                </div>
              </div>
            )}
          </div>
        );
      },
    },
  ];

  if (
    props.isAdmin ||
    appState.userInfo?.role === 'teamLead' ||
    appState.userInfo?.role === 'departmentLead' ||
    appState.userInfo?.role === 'departmentHead'
  ) {
    const newColumn = {
      title: <div style={{ fontWeight: 400 }}>הרשאות</div>,
      dataIndex: 'role',
      key: 'role',
      width: '7vw',
      sorter: (a: any, b: any) => a.role.localeCompare(b.role),
      render: (text: string, record: any) =>
        record._id === props.editId ? (
          <div className={style.textContainer}>
            <Select
              style={{ width: '6vw' }}
              defaultValue={
                text === 'readonly'
                  ? props.isManager
                    ? 'departmentLead'
                    : 'readonly'
                  : text
              }
              dropdownStyle={{ direction: 'rtl' }}
              onChange={(value) => setRole(value)}
            >
              {props.isAdmin && <Option value="admin">אדמין</Option>}
              {!props.isManager && <Option value="teamLead">ראש צוות</Option>}
              {!props.isManager && <Option value="readonly">חבר צוות</Option>}
              {props.isManager && <Option value="departmentLead">ראש מחלקה</Option>}
              {props.isManager && (
                <Option value="readonlyLead">צופה / אחר</Option>
              )}
              {props.isManager && <Option value="taskAssigner">משבץ מטלות</Option>}
            </Select>
          </div>
        ) : (
          <div className={style.textContainer}>
            <span className={style.text}>{convertRoleToHE(text)}</span>
          </div>
        ),
    };

    columns.splice(columns.length - 1, 0, newColumn);
  }

  if (props.isManager) {
    columns = columns.filter((col) => col.key !== 'closedType');
  }

  if (props.isonCall) {
    const activeMilLength = appState.activeTeamUsers.filter((user) => {
      return (
        user.isonCall &&
        user.archive.some((archive) => {
          return archive.team === appState.activeTeamId && !archive.state;
        })
      );
    }).length;
    let columnsMil = [
      {
        title: <div style={{ fontWeight: 400 }}>פעיל בתאריכים</div>,
        dataIndex: 'activeDates',
        key: 'activeDates',
        width: '18vw',
        render: (_: any, record: any) => {
          return record._id === props.editId ? (
            <div dir='ltr' className={style.textContainer}>
              {editMode ? (
                <DatePicker
                  locale={gregorian_he}
                  className='rmdp-rtl'
                  weekStartDayIndex={0}
                  minDate={startOfWeek}

                  containerStyle={{
                    position: activeMilLength < 10 ? 'fixed' : 'initial',
                    zIndex: 2,
                  }}
                  multiple
                  scrollSensitive
                  calendarPosition="top"
                  currentDate={new DateObject()}
                  style={{ width: '15vw', direction: 'ltr' }}

                  value={selectedDates}
                  onChange={(date) => {
                    setSelectedDates(date);
                  }}
                  mapDays={({ date }) => {
                    if (isDisabled(date, record)) {
                      return {
                        disabled: true,
                        style: { color: 'red', textDecoration: 'line-through' },
                      };
                    }
                    if (isDone(date, record)) {
                      return {
                        disabled: true,
                        style: {
                          color: 'white',
                          backgroundColor: 'gray',
                          textDecoration: 'line-through',
                        },
                      };
                    }
                  }}
                />
              ) : (
                <div>יהיה ניתן לבחור תאריכים אחרי יצירת העובד </div>
              )}
            </div>
          ) : (
            <div className={style.ilDates}>
              {formatConsecutiveDates(
                record.activeDates
                  .filter((activeDate) => activeDate.team === appState.activeTeamId)[0]
                  ?.date?.filter((date) => {
                    const today = new Date();
                    today.setHours(0, 0, 0, 0);
                    const compareDate = new Date(date);
                    compareDate.setHours(0, 0, 0, 0);
                    return today.getTime() <= compareDate.getTime();
                  }) || []
              )}
            </div>
          );
        },
      },
    ];
    columns = columns.filter(
      (col) => col.key !== 'closedType' && col.key !== 'active',
    );
    columns.splice(5, 0, ...columnsMil);
  }

  const handleEditMode = (record: any, stateOfEditMode: boolean) => {
    if (stateOfEditMode) {
      props.setEditIdID(record._id);
      setEditedName(record.name);
      setEditedUserName(record.username);
      setworkId(record.workId);
      setProfession(record.profession);
      setsection(record.section);

      setSelectedDates(
        record.activeDates
          .filter((activeDate) => activeDate.team === appState.activeTeamId)[0]
          ?.date?.filter((date) => {
            return new Date().getTime() < new Date(date).getTime();
          }),
      );
      setSwitchValue(record.active);
      setRole(record.role);
      setVacationInfo({
        intervalWeeks: record.vacationGroup,
        vacationType: record.vacationType,
        groupIndex: record.vacationGroupIndex,
        type: record.vacationTypeVersion,
      });
      setEditMode(stateOfEditMode);
    } else {
      setEditMode(false);
      props.setEditIdID(null);
      props.setNewUser(null);
    }
    setVisibleModalOfEdit(false);
  };

  const onChangeSwitchValueOfActive = (checked: any, record: any) => {
    record.active = checked;
    setSwitchValue(checked);
  };

  const saveChanges = async (record: any) => {
    let validation: {
      [key: string]: {
        minLength: number;
        maxLength: number | undefined;
        value: string;
        message: string;
      };
    } = {
      editName: {
        minLength: 1,
        maxLength: undefined,
        value: editName,
        message: 'חייב להקליד שם',
      },
      editUserName: {
        minLength: 1,
        maxLength: undefined,
        value: editUserName,
        message: 'חייב להקליד שם משתמש',
      },
      section: {
        minLength: 1,
        maxLength: undefined,
        value: section ?? '',
        message: 'חייב לבחור אזור',
      },
    };

    validation.profession = {
      minLength: 1,
      maxLength: undefined,
      value: profession ?? '',
      message: 'חובה לבחור תפקיד',
    };

    if (props.isAdmin) {
      validation.role = {
        minLength: 1,
        maxLength: undefined,
        value: role,
        message: 'חייב להקליד תפקיד',
      };
    }

    const invalorgield = Object.entries(validation).find(
      ([key, { minLength, maxLength, value }]) =>
        (minLength && value?.length < minLength) ||
        (maxLength && value?.length > maxLength) ||
        (key === 'role' &&
          ![
            'admin',
            'departmentLead',
            'readonlyLead',
            'taskAssigner',
            'teamLead',
            'readonly',
          ].includes(value)),
    );

    if (invalorgield) {
      openNotification(`${invalorgield[1].message}`, 'error');
      return;
    }

    props.setEditIdID(null);
    let updatedRecord = {
      ...record,
      name: editName,
      username: editUserName,
      workId: workId,
      profession: profession,
      section: section,
      active: switchValue,
      activeDates:
        record.activeDates.filter(
          (activeDate) => activeDate.team !== appState.activeTeamId,
        ) ?? [],
      role: role,
      isManager: ['readonly', 'teamLead'].includes(role) ? false : true,
      vacationGroup: vacationInfo.intervalWeeks,
      vacationType: vacationInfo.vacationType,
      vacationGroupIndex: vacationInfo.groupIndex,
      vacationTypeVersion: vacationInfo.type,
    };

    updatedRecord.teamViewPermissions = [appState.activeTeamId];
    updatedRecord.activeDates.push({
      date: selectedDates,
      team: appState.activeTeamId,
    });

    if (editMode) {
      const res = await appState.updateUser(
        updatedRecord,
        appState.activeTeamId ?? '',
        updatedRecord._id,
      );
      openNotification(
        res.errors ? 'שגיאה בפרטים ' : res.msg,
        res.code !== 200 ? 'error' : 'success',
      );

      setEditMode(false);
    } else {
      if (props.isonCall) {
        updatedRecord.isonCall = true;
      }
      delete updatedRecord['_id'];
      const res = await appState.createUser(updatedRecord);
      openNotification(
        res.errors ? 'שגיאה פרטים חסרים' : res.msg,
        res.code !== 200 ? 'error' : 'success',
      );
    }
    props.setNewUser(null);
    setworkId('');
    setProfession(undefined);
    setsection(undefined);
    setSwitchValue(true);
    setSelectedDates([]);
    updatedRecord = {};
  };

  const scrollToNewRow = () => {
    const tableBody = tableRef.current?.querySelector('.ant-table-body');
    tableBody?.scrollTo({ top: tableBody.scrollHeight, behavior: 'smooth' });
  };

  useEffect(() => {
    if (props.newUser) {
      scrollToNewRow();
      if (props.newUser?.isManager) {
        setRole('departmentLead');
      } else if (!props.newUser?.isManager) {
        setRole('readonly');
      }
    }
  }, [props.newUser]);

  return (
    <ConfigProvider
      theme={{
        components: {
          Button: {
            defaultHoverBg: 'rgba(93, 162, 226, 0.2)',
            colorIconHover: 'red',
          },
        },
      }}
    >
      <div className={style.headerList}>
        <ConfigProvider>
          <div
            ref={tableRef}
            style={{
              width: '100%',
              direction: 'rtl',
              borderRadius: 10,
            }}
          >
            <Table
              columns={columns}
              dataSource={[
                ...appState.activeTeamUsers
                  ?.filter(
                    (user) =>
                      getUserDataForTeam(user, appState.activeTeamId ?? '')
                        .archive === false &&
                      user.isonCall === props.isonCall &&
                      user.isManager === props.isManager,
                  )
                  .sort((a, b) => a.name.localeCompare(b.name)),
                ...(props.newUser ? [props.newUser] : []),
              ]}
              style={{
                width: '100%',
                direction: 'rtl',
                borderRadius: 10,
              }}
              scroll={{ y: '70vh' }}
              pagination={false}
              rowClassName={style.row}
              className="custom-table"
            />
          </div>
        </ConfigProvider>

        {props.showTableArchive && (
          <ConfigProvider>
            <Modal
              width={'100vw'}
              open={props.showTableArchive}
              onCancel={() => props.setShowTableArchive(false)}
              onOk={() => props.setShowTableArchive(false)}
            >
              <Table
                columns={columns}
                dataSource={[
                  ...appState.activeTeamUsers?.filter(
                    (user) =>
                      getUserDataForTeam(user, appState.activeTeamId ?? '')
                        .archive === true &&
                      user.isonCall === props.isonCall &&
                      user.isManager === props.isManager,
                  ),
                  ...(props.newUser ? [props.newUser] : []),
                ]}
                style={{ width: '100%', direction: 'rtl' }}
                pagination={false}
              />
            </Modal>
          </ConfigProvider>
        )}
      </div>
      <Modal
        style={{ direction: 'rtl' }}
        open={visibleModalOfDelete}
        onCancel={() => setVisibleModalOfDelete(false)}
        onOk={() => onDelete(idToDelete ?? '')}
        okText="כן"
        cancelText="בטל"
      >
        <p>האם אתה בטוח שאתה רוצה למחוק את השורה?</p>
      </Modal>

    </ConfigProvider>
  );
});

export default UserTable;