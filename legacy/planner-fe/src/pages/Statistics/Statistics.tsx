import { useEffect, useMemo, useState } from 'react';
import { observer } from 'mobx-react';
import { runInAction } from 'mobx';
import { startOfWeek, addDays } from 'date-fns';
import axios from 'axios';
import styles from './Statistics.module.css';
import { useAppState } from '../../state/appState';
import StatisticsHeader from './StatisticsHeader/StatisticsHeader';
import ShiftsCards from './ShiftsCards/ShiftsCards';
import JusticeCards from './JusticeCards/JusticeCards';
import TasksAndChores from './TasksAndChores/TasksAndChores';

const isSameDay = (a: Date | string, b: Date | string) => {
  const da = new Date(a);
  const db = new Date(b);
  return (
    da.getFullYear() === db.getFullYear() &&
    da.getMonth() === db.getMonth() &&
    da.getDate() === db.getDate()
  );
};

const Statistics = observer(() => {
  const appState = useAppState();

  const [rangeMode, setRangeMode] = useState<'day' | 'week' | 'month'>('week');
  const [vacationData, setVacationData] = useState<any[]>([]);

  useEffect(() => {
    runInAction(() => {
      appState.setDisplayType(rangeMode);
    });
  }, [rangeMode]);

  useEffect(() => {
    const work = appState.selectedDate ? new Date(appState.selectedDate) : new Date();
    let range: Date[];

    if (rangeMode === 'day') {
      range = [new Date(work.getFullYear(), work.getMonth(), work.getDate())];
    } else if (rangeMode === 'week') {
      const start = startOfWeek(work, { weekStartsOn: 0 });
      range = Array.from({ length: 7 }, (_, i) => addDays(start, i));
    } else {
      const start = new Date(work.getFullYear(), work.getMonth(), 1);
      const end = new Date(work.getFullYear(), work.getMonth() + 1, 0);
      range = [];
      for (let d = new Date(start); d <= end; d = addDays(d, 1)) {
        range.push(new Date(d));
      }
    }

    runInAction(() => {
      appState.dateRange = range;
    });
  }, [rangeMode, appState.selectedDate]);

  useEffect(() => {
    const fetchVacations = async () => {
      try {
        const myUrl = process.env.REACT_APP_SERVER;
        const token = document.cookie.match(/user-token=([^;]+)/);
        const res = await axios.get(`${myUrl}/vacation/get-request`, {
          withCredentials: true,
          headers: { Authorization: `Bearer ${token && token[1]}` },
        });
        if (res.status === 200) setVacationData(res.data.vacationRequest ?? []);
      } catch (e) {
        console.error('statistics - fetch vacations', e);
      }
    };
    fetchVacations();
  }, []);

  const filteredSlots = useMemo(
    () =>
      (appState.teamSlots ?? []).filter((slot) =>
        appState.dateRange?.some((date) => isSameDay(new Date(slot.date), date)),
      ),
    [appState.teamSlots, appState.dateRange],
  );

  const selectedUsers = appState.selectedUsers ?? [];

  return (
    <div className={styles.container}>
      <StatisticsHeader rangeMode={rangeMode} setRangeMode={setRangeMode} />

      {/* משמרות – כל הסוגים */}
      <ShiftsCards filteredSlots={filteredSlots} rangeMode={rangeMode} />

      {/* צדק – ללא סינון */}
      <JusticeCards
        filteredSlots={filteredSlots}
        users={selectedUsers}
        rangeMode={rangeMode}
      />

      {/* מטלות וחופשות – כל הסוגים */}
      <TasksAndChores
        filteredSlots={filteredSlots}
        users={selectedUsers}
        vacationData={vacationData}
        rangeMode={rangeMode}
      />
    </div>
  );
});

export default Statistics;