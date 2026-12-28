import { useEffect, useMemo, useState } from 'react';
import { observer } from 'mobx-react';
import { format, addDays } from 'date-fns';
import { Button, ConfigProvider, Input, Space, Table, Popover } from 'antd';
import { EyeOutlined, SearchOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { useAppState } from '../../../state/appState';
import UserTasksModal from './UserTasksModal/UserTasksModal';
import styles from './TasksAndChores.module.css';

interface Props {
  filteredSlots: any[];
  users: any[];
  vacationData: any[];
  rangeMode: 'day' | 'week' | 'month';
}

const isSameDay = (a: Date | string, b: Date | string) => {
  const da = new Date(a);
  const db = new Date(b);
  return (
    da.getFullYear() === db.getFullYear() &&
    da.getMonth() === db.getMonth() &&
    da.getDate() === db.getDate()
  );
};

const TasksAndChores = observer(({ filteredSlots, users, vacationData, rangeMode }: Props) => {
  const appState = useAppState();
  const s = styles as any;

  const [selectedUserStats, setSelectedUserStats] = useState<any>(null);

  const [tasksSearch, setTasksSearch] = useState('');
  const [entriesSearch, setEntriesSearch] = useState('');
  const [tasksSearchOpen, setTasksSearchOpen] = useState(false);
  const [entriesSearchOpen, setEntriesSearchOpen] = useState(false);

  const effectiveDateRange = useMemo(() => {
    if (rangeMode === 'month') {
      const work = appState.selectedDate ? new Date(appState.selectedDate) : new Date();
      const start = new Date(work.getFullYear(), work.getMonth(), 1);
      const end = new Date(work.getFullYear(), work.getMonth() + 1, 0);
      const days: Date[] = [];
      for (let d = new Date(start); d <= end; d = addDays(d, 1)) {
        days.push(new Date(d));
      }
      return days;
    }
    return appState.dateRange ?? [];
  }, [rangeMode, appState.selectedDate, appState.dateRange]);

  const allSlotsInRange = useMemo(() => {
    return (appState.teamSlots ?? []).filter((slot: any) =>
      effectiveDateRange.some((date: Date) => isSameDay(new Date(slot.date), date)),
    );
  }, [appState.teamSlots, effectiveDateRange]);

  useEffect(() => {
    if (!appState.activeTeamId) return;

    if (typeof appState.loadRange === 'function') {
      appState.loadRange(appState.activeTeamId);
      return;
    }

    const slotIds = (allSlotsInRange ?? [])
      .map((slot: any) => slot._id?.toString())
      .filter(Boolean) as string[];

    if (slotIds.length && typeof appState.getSlotTaskByIds === 'function') {
      appState.getSlotTaskByIds(slotIds);
    }
  }, [
    appState.activeTeamId,
    appState.filterStartDate,
    appState.filterEndDate,
    appState.loadRange,
    allSlotsInRange,
  ]);

  const tasks = appState.tasks ?? [];

  const slotTaskMap = useMemo(() => {
    const map = new Map<string, any>();
    tasks.forEach((t: any) => {
      const slotId = t?.slotId?.toString() ?? t?.slot_id?.toString();
      if (slotId) map.set(slotId, t);
    });
    return map;
  }, [tasks]);

  const taskStats = useMemo(
    () =>
      (users ?? []).map((user: any) => {
        let total = 0;
        let completed = 0;
        const tasksList: any[] = [];

        (allSlotsInRange ?? []).forEach((slot: any) => {
          if (slot.shift?.type !== 'shift') return;

          const slotId = slot._id?.toString();
          if (!slotId) return;

          const slotTask = slotTaskMap.get(slotId);
          if (slotTask) {
            const taskByUser = slotTask.taskByUser ?? [];
            const entry = taskByUser.find(
              (e: any) =>
                e?.user?._id?.toString() === user._id?.toString() ||
                e?.user?.toString() === user._id?.toString() ||
                e?.user?.id?.toString() === user._id?.toString(),
            );

            if (entry?.tasks) {
              entry.tasks.forEach((t: any) => {
                total++;
                if (t.completed) completed++;
                tasksList.push({
                  task: t.task ?? '',
                  completed: t.completed ?? false,
                  slotId: slotId,
                  slotTitle: slot.shift?.title ?? '',
                  slotColor: slot.shift?.color ?? slot.color ?? '#ccc',
                  date: slot.date,
                  startTime: slot.shift?.startTime ?? '',
                  endTime: slot.shift?.endTime ?? '',
                });
              });
            }
          }
        });

        return { user, total, completed, tasks: tasksList };
      }),
    [users, allSlotsInRange, slotTaskMap],
  );

  const sortedTaskStats = useMemo(
    () => [...taskStats].sort((a, b) => b.total - a.total || b.completed - a.completed),
    [taskStats],
  );

  const filteredTaskStats = useMemo(() => {
    const search = tasksSearch.toLowerCase();
    return sortedTaskStats.filter((row: any) =>
      (row.user?.name ?? '').toLowerCase().includes(search) ||
      String(row.total).includes(search) ||
      String(row.completed).includes(search),
    );
  }, [sortedTaskStats, tasksSearch]);

  const choresRows = useMemo(() => {
    const rows: any[] = [];

    (allSlotsInRange ?? []).forEach((slot: any) => {
      if (slot.shift?.type !== 'chore') return;

      (slot.users ?? []).forEach((user: any) => {
        const userId = user?._id?.toString() ?? user?.toString();

        const isSelected = (users ?? []).some(
          (u: any) =>
            u?._id?.toString() === userId ||
            u?.toString() === userId ||
            u?.user?._id?.toString() === userId,
        );

        if (isSelected) {
          rows.push({
            user,
            title: slot.shift.title,
            date: new Date(slot.date),
            kind: 'chore',
          });
        }
      });
    });

    return rows;
  }, [allSlotsInRange, users]);

  const vacationRows = useMemo(() => {
    const rows: any[] = [];

    const range = effectiveDateRange;
    if (range.length === 0) return rows;

    const rangeStart = new Date(range[0]);
    rangeStart.setHours(0, 0, 0, 0);
    const rangeEnd = new Date(range[range.length - 1]);
    rangeEnd.setHours(23, 59, 59, 999);

    (vacationData ?? []).forEach((v: any) => {
      const start = new Date(v?.startDate ?? v?.date ?? v?.dates?.start);
      const end = new Date(v?.endDate ?? v?.date ?? v?.dates?.end ?? start);
      if (isNaN(start.getTime())) return;

      const days: Date[] = [];
      const cur = new Date(start);
      while (cur <= end) {
        days.push(new Date(cur));
        cur.setDate(cur.getDate() + 1);
      }

      const inRange = days.filter((d) => d >= rangeStart && d <= rangeEnd);
      if (inRange.length === 0) return;

      const userId = v?.userId ?? v?.user?._id ?? v?.user ?? v?.employeeId;
      const user = (users ?? []).find(
        (u: any) =>
          u?._id?.toString() === userId?.toString() ||
          u?.name === v?.userName ||
          u?.name === v?.user?.name,
      );
      if (!user) return;

      inRange.forEach((day) => {
        rows.push({
          user,
          title: v?.reason ?? v?.type ?? v?.vacationType ?? 'חופשה',
          date: day,
          kind: 'vacation',
        });
      });
    });

    (allSlotsInRange ?? []).forEach((slot: any) => {
      if (slot.shift?.type === 'absence') {
        (slot.users ?? []).forEach((slotUser: any) => {
          const slotUserId = slotUser?._id?.toString() ?? slotUser?.toString();

          const user = (users ?? []).find(
            (u: any) =>
              u?._id?.toString() === slotUserId ||
              u?.toString() === slotUserId ||
              u?.name === slotUser?.name,
          );

          if (!user) return;

          rows.push({
            user,
            title: slot.shift?.title ?? 'חופשה',
            date: new Date(slot.date),
            kind: 'vacation',
          });
        });
      }
    });

    return rows;
  }, [allSlotsInRange, users, vacationData, effectiveDateRange]);

  const allEntries = useMemo(() => {
    const entries: any[] = [];

    choresRows.forEach(entry => {
      entries.push({ ...entry, category: 'chore' });
    });

    vacationRows.forEach(entry => {
      entries.push({ ...entry, category: 'vacation' });
    });

    return entries.sort((a: any, b: any) => {
      const dateA = new Date(a.date).getTime();
      const dateB = new Date(b.date).getTime();
      if (dateA !== dateB) return dateA - dateB;
      if (a.category !== b.category) return a.category === 'chore' ? -1 : 1;
      return (a.user?.name ?? '').localeCompare(b.user?.name ?? '');
    });
  }, [choresRows, vacationRows]);

  const filteredAllEntries = useMemo(() => {
    const search = entriesSearch.toLowerCase();
    return allEntries.filter((entry: any) => {
      const categoryText = entry.category === 'chore' ? 'מטלה' : 'חופשה';
      return (
        (entry.user?.name ?? '').toLowerCase().includes(search) ||
        (entry.title ?? '').toLowerCase().includes(search) ||
        categoryText.includes(search) ||
        format(entry.date, 'dd/MM').includes(search)
      );
    });
  }, [allEntries, entriesSearch]);

  const tasksColumns: ColumnsType<any> = [
    {
      title: 'שם',
      dataIndex: 'user',
      key: 'user',
      sorter: (a: any, b: any) => (a.user?.name ?? '').localeCompare(b.user?.name ?? ''),
      render: (_: any, row: any) => (
        <div style={{ display: 'flex', alignItems: 'center', width: '100%' }}>
          <span style={{ whiteSpace: 'nowrap' }}>
            {row.user?.name ?? 'לא ידוע'}
          </span>
          {row.total > 0 && (
            <Button
              type="text"
              size="small"
              icon={<EyeOutlined />}
              style={{ color: 'var(--selected)', marginInlineStart: 'auto' }}
              onClick={() => setSelectedUserStats(row)}
            />
          )}
        </div>
      ),
    },
    {
      title: 'כמות',
      dataIndex: 'total',
      key: 'total',
      sorter: (a: any, b: any) => a.total - b.total,
    },
    {
      title: 'הושלמו',
      dataIndex: 'completed',
      key: 'completed',
      sorter: (a: any, b: any) => a.completed - b.completed,
    },
  ];

  const entriesColumns: ColumnsType<any> = [
    {
      title: 'תאריך',
      dataIndex: 'date',
      key: 'date',
      render: (date: Date) => format(date, 'dd/MM'),
      sorter: (a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime(),
    },
    {
      title: 'סוג',
      dataIndex: 'category',
      key: 'category',
      render: (category: string) => (
        <span
          className={`${s.kindBadge} ${category === 'chore' ? s.kindChore : s.kindAbsence
            }`}
        >
          {category === 'chore' ? 'מטלה' : 'חופשה'}
        </span>
      ),
    },
    {
      title: 'עובד',
      dataIndex: 'user',
      key: 'user',
      render: (_: any, entry: any) => entry.user?.name ?? entry.user ?? 'לא ידוע',
    },
    {
      title: 'פירוט',
      dataIndex: 'title',
      key: 'title',
    },
  ];

  const renderTasksSearchContent = (
    <div style={{ padding: 8, direction: 'rtl' }}>
      <Input
        autoFocus
        placeholder="חפש לפי שם, כמות, הושלמו"
        value={tasksSearch}
        onChange={(e) => setTasksSearch(e.target.value)}
        style={{ width: 200, marginBottom: 8, display: 'block' }}
      />
      <Space>
        <Button
          size="small"
          style={{ width: 90 }}
          onClick={() => {
            setTasksSearch('');
            setTasksSearchOpen(false);
          }}
        >
          נקה
        </Button>
        <Button
          type="primary"
          size="small"
          style={{ width: 90, backgroundColor: '#1fb0b0' }}
          onClick={() => setTasksSearchOpen(false)}
        >
          אישור
        </Button>
      </Space>
    </div>
  );

  const renderEntriesSearchContent = (
    <div style={{ padding: 8, direction: 'rtl' }}>
      <Input
        autoFocus
        placeholder="חפש לפי תאריך, סוג, עובד, פירוט"
        value={entriesSearch}
        onChange={(e) => setEntriesSearch(e.target.value)}
        style={{ width: 220, marginBottom: 8, display: 'block' }}
      />
      <Space>
        <Button
          size="small"
          style={{ width: 90 }}
          onClick={() => {
            setEntriesSearch('');
            setEntriesSearchOpen(false);
          }}
        >
          נקה
        </Button>
        <Button
          type="primary"
          size="small"
          style={{ width: 90, backgroundColor: '#1fb0b0' }}
          onClick={() => setEntriesSearchOpen(false)}
        >
          אישור
        </Button>
      </Space>
    </div>
  );

  return (
    <ConfigProvider
      theme={{
        components: {
          Table: {
            headerBg: 'rgb(224, 238, 236)',
            headerColor: '#333',
          },
        },
      }}
    >
      <div className={s.part3}>
        <div className={s.colTasks}>
          <div className={s.greenTitle}>
            <span>סיכום משימות</span>
            <Popover
              open={tasksSearchOpen}
              onOpenChange={setTasksSearchOpen}
              trigger="click"
              placement="bottomRight"
              content={renderTasksSearchContent}
            >
              <Button
                type="text"
                size="small"
                className={s.searchButton}
                icon={
                  <SearchOutlined
                    style={{
                      color: tasksSearch ? 'var(--selected)' : '#fff',
                      fontSize: 16,
                    }}
                  />
                }
              />
            </Popover>
          </div>

          <div className={s.dataTableWrap}>
            <Table
              className={s.dataTable}
              columns={tasksColumns}
              dataSource={filteredTaskStats}
              rowKey={(row: any) => row.user?._id?.toString() ?? Math.random().toString()}
              pagination={false}
              size="small"
              locale={{
                emptyText: (
                  <div className={s.empty}>
                    {tasksSearch ? `אין תוצאות ל-"${tasksSearch}"` : 'אין עובדים להצגה'}
                  </div>
                ),
              }}
            />
          </div>
        </div>

        <div className={s.colChores}>
          <div className={s.greenTitle}>
            <span>מטלות וחופשות</span>
            <Popover
              open={entriesSearchOpen}
              onOpenChange={setEntriesSearchOpen}
              trigger="click"
              placement="bottomRight"
              content={renderEntriesSearchContent}
            >
              <Button
                type="text"
                size="small"
                className={s.searchButton}
                icon={
                  <SearchOutlined
                    style={{
                      color: entriesSearch ? 'var(--selected)' : '#fff',
                      fontSize: 16,
                    }}
                  />
                }
              />
            </Popover>
          </div>

          <div className={s.dataTableWrap}>
            <Table
              className={s.dataTable}
              columns={entriesColumns}
              dataSource={filteredAllEntries}
              rowKey={(entry: any) =>
                `${entry.category}-${entry.user?._id ?? Math.random()}-${entry.date}-${entry.title ?? ''}`
              }
              pagination={false}
              size="small"
              locale={{
                emptyText: (
                  <div className={s.empty}>
                    {entriesSearch ? `אין תוצאות ל-"${entriesSearch}"` : 'אין מטלות או חופשות בטווח הנבחר'}
                  </div>
                ),
              }}
            />
          </div>
        </div>

        <UserTasksModal
          open={!!selectedUserStats}
          userStats={selectedUserStats}
          onClose={() => setSelectedUserStats(null)}
        />
      </div>
    </ConfigProvider>
  );
});

export default TasksAndChores;