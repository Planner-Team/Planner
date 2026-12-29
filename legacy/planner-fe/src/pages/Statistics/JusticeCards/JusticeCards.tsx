import { useMemo, useState } from 'react';
import { observer } from 'mobx-react';
import { Button } from 'antd';
import { ArrowUpOutlined, ArrowDownOutlined } from '@ant-design/icons';
import { useAppState } from '../../../state/appState';
import Photo from '../../../utils/Photo';
import styles from './JusticeCards.module.css';

interface Props {
  filteredSlots: any[];
  users: any[];
  rangeMode: 'day' | 'week' | 'month';
}

const JusticeCards = observer(({ filteredSlots, users, rangeMode }: Props) => {
  const appState = useAppState();
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc'); 

  const balanceLabel =
    rangeMode === 'day' ? 'מאזן יומי' : rangeMode === 'week' ? 'מאזן שבועי' : 'מאזן חודשי';

  const justiceShifts = useMemo(
    () =>
      (appState.activeTeamShiftsAllTypes ?? [])
        .filter((shift: any) => !shift.archives)
        .filter((shift: any) =>
          (appState.selectedShift ?? []).includes(shift.type) ||
          (appState.selectedShift ?? []).includes(shift.title + '-' + shift.notes),
        ),
    [appState.activeTeamShiftsAllTypes, appState.selectedShift],
  );

  const userCards = useMemo(() => {
    const counts: Record<string, Record<string, number>> = {};
    (users ?? []).forEach((u: any) => {
      counts[u.name] = {};
    });

    filteredSlots.forEach((slot) => {
      const shiftTitle = slot.shift?.title ?? '';
      slot.users?.forEach((user: any) => {
        if (users.some((u: any) => u.name === user.name)) {
          counts[user.name][shiftTitle] =
            (counts[user.name][shiftTitle] ?? 0) + 1;
        }
      });
    });

    return (users ?? []).map((user: any) => {
      const shiftRows = justiceShifts.map((shift: any) => {
        const count = counts[user.name]?.[shift.title] ?? 0;
        const scale = shift.scaleValue ?? 1;
        return { shift, count, points: count * scale };
      });

      shiftRows.sort((a, b) => {
        if (sortOrder === 'desc') return b.points - a.points;     
        return a.points - b.points;                                
      });

      const balance = shiftRows.reduce((sum, r) => sum + r.points, 0);
      return { user, shiftRows, balance };
    });
  }, [users, justiceShifts, filteredSlots, sortOrder]);

  return (
    <div className={styles.part}>
      <div className={styles.headerWithButton}>
        <span className={styles.partTitle}>טבלת צדק</span>
        <Button
          size="small"
          className={styles.sortButton}
          icon={sortOrder === 'desc' ? <ArrowDownOutlined /> : <ArrowUpOutlined />}
          onClick={() => setSortOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'))}
        >
          {sortOrder === 'desc' ? 'יורד' : 'עולה'}
        </Button>
      </div>

      {userCards.length === 0 ? (
        <div className={styles.emptyState}>אין משתמשים שנבחרו</div>
      ) : (
        <div className={styles.cardsRow}>
          {userCards.map((card: any) => (
            <div key={card.user._id} className={styles.userCard}>
              <div className={styles.userHeader}>
                <div className={styles.avatar}>
                  <Photo
                    big={false}
                    workId={card.user.workId}
                    username={card.user?.username}
                    name={card.user.name}
                  />
                </div>
                <div className={styles.userInfo}>
                  <span className={styles.userName}>{card.user.name}</span>
                  <span className={styles.userBalance}>
                    {balanceLabel}: {card.balance}
                  </span>
                </div>
              </div>

              <div className={styles.shiftListHeader}>
                <span>שם משמרת</span>
                <span>כמות הנקודות</span>
              </div>

              <div className={styles.shiftList}>
                {card.shiftRows.map((row: any) => (
                  <div key={row.shift._id} className={styles.shiftRow}>
                    <span
                      className={styles.shiftName}
                      style={{ borderRightColor: row.shift.color }}
                    >
                      {row.shift.title}
                    </span>
                    <span
                      className={row.points === 0 ? styles.pointsZero : styles.points}
                    >
                      {row.points}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
});

export default JusticeCards;