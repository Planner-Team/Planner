import React, { FunctionComponent, useState, useRef } from 'react';
import styles from './ShiftCard.module.css';
import { message, Tooltip } from 'antd';
import { CloseOutlined } from '@ant-design/icons';
import { observer } from 'mobx-react';
import { isSameDay } from 'date-fns';
import { calendarUIStore } from '../../../state/CalendarUIStore';
import UserCard from '../UserCard/UserCard';
import { AppState, useAppState } from '../../../state/appState';
import { PopulateSlot, PopulateUser } from '../../../utils/types';
import OperationalStarIcon from '../../../utils/star_filled.svg';
import { getTextColor } from '../../../utils/getTextColor';
import { LazyTooltip } from '../../../components/common/LazyTooltip';
import { slotKey, userDayKey } from '../../../utils/lookup';

interface ShiftCardProps {
  handleSelectEvent: (slot: any) => void;
  selectedSlots: PopulateSlot[];
  absenceByUserDay: Map<string, AppState['usersInAbsence'][number]>;
  choreByUserDay: Map<string, AppState['usersInChore'][number]>;
  dropHandler: (
    e: React.DragEvent<HTMLDivElement>,
    slot: any,
    dates: Date[],
  ) => void;
  setSelectedSlots: React.Dispatch<React.SetStateAction<PopulateSlot[]>>;
  isFocus: number[];
  setIsFocus: React.Dispatch<React.SetStateAction<number[]>>;
  index: number;
  slot: PopulateSlot;
  type: string;
  canEdit?: boolean;
}

const ShiftCard: FunctionComponent<ShiftCardProps> = ({
  slot,
  selectedSlots,
  absenceByUserDay,
  choreByUserDay,
  setSelectedSlots,
  isFocus,
  index,
  dropHandler,
  type,
  setIsFocus,
  handleSelectEvent,
  canEdit = true,
}) => {
  const appState = useAppState();
  const ref = useRef<HTMLDivElement | null>(null);
  const [isInCard, setIsInCard] = useState<boolean>(false);

  function brightenColor(hex: string, percent: number) {
    const rgb = parseInt(hex.slice(1), 16);
    let r = (rgb >> 16) & 0xff;
    let g = (rgb >> 8) & 0xff;
    let b = (rgb >> 0) & 0xff;

    r = Math.max(Math.min(255, r + (r * percent) / 100), 0);
    g = Math.max(Math.min(255, g + (g * percent) / 100), 0);
    b = Math.max(Math.min(255, b + (b * percent) / 100), 0);

    return '#' + ((r << 16) | (g << 8) | b).toString(16).padStart(6, '0');
  }

  const HandleXBtnClick = async (
    e: React.MouseEvent<HTMLDivElement, MouseEvent>,
    slot: PopulateSlot,
  ) => {
    e.stopPropagation();
    if (slot._id) appState.deleteSlot(slot._id.toString());
  };

  const onboardingTarget = calendarUIStore.onboardingTargetSlot;
  const isOnboardingTarget =
    !!onboardingTarget &&
    onboardingTarget.shiftId === slot.shift?._id?.toString() &&
    isSameDay(new Date(slot.date), new Date(onboardingTarget.date));

  const assignedCount = slot.users?.length ?? 0;
  const staffing = slot.shift?.staffing;
  const selectedKey = slotKey(slot);
  const isSelected = selectedSlots.some(
    (obj) => slotKey(obj) === selectedKey,
  );
  const selectedClass = isSelected
    ? styles['selected-slot']
    : styles['non-selected-slot'];
  const userCount = slot.users?.length ?? 0;

  return (
    <div
      onMouseEnter={() => setIsInCard(true)}
      onMouseLeave={() => setIsInCard(false)}
      data-tour="assign-slot"
      data-tour-target-slot={isOnboardingTarget ? 'true' : undefined}
      className={`${styles['slot-container']} ${selectedClass}`}
      onDragOver={(e) => {
        if (canEdit && appState.filteredUsers.length === 0) e.preventDefault();
      }}
      onDrop={(e) => {
        if (!canEdit) return;
        e.preventDefault();

        let userData: any;
        try {
          userData = JSON.parse(e.dataTransfer.getData('text'));
        } catch {
          return;
        }

        if (userData.from !== 'userCard') {
          return;
        }

        if (userData.type !== 'shift') return;

        if (appState.filteredUsers.length === 0) {

          const targetDate = new Date(slot.date);
          const userInAbsenceFinded = absenceByUserDay.get(
            userDayKey(userData.user._id, targetDate),
          );
          if (userInAbsenceFinded) {
            message.error(`המשתמש ב${userInAbsenceFinded.title} `);
          }

          const isUserInChore = choreByUserDay.get(
            userDayKey(userData.user._id, targetDate),
          );
          if (isUserInChore) {
            message.error(`המשתמש ב${isUserInChore.title} `);
          }

          const dates = [new Date(slot.date)];

          isFocus.forEach((dateIndex) => {
            const focusedDate = appState.dateRange[dateIndex];
            if (
              focusedDate &&
              new Date(focusedDate).getDate() !== new Date(slot.date).getDate()
            ) {
              dates.push(focusedDate);
            }
          });

          dropHandler(e, slot, dates);
        }
      }}
      onClick={() => {
        if (userCount > 0) handleSelectEvent(slot);
      }}
      style={{ height: canEdit ? '' : '10vw' , width: canEdit ? '100%' : '9vw'}}
    >
      <div
        ref={ref}
        data-tour="assign-slot-header"
        title={
          isSelected
            ? 'לחץ לביטול הבחירה'
            : 'לחץ לבחירת המשמרת (אפשר לבחור כמה ולגרור עובד לאחת מהן)'
        }
        onClick={(e) => {
          if (!canEdit) return;
          e.stopPropagation();
          // Shift selection and day selection are separate multi-select modes.
          setIsFocus([]);
          setSelectedSlots((prevState) => {
            if (prevState.some((obj) => slotKey(obj) === selectedKey)) {
              return prevState.filter((obj) => slotKey(obj) !== selectedKey);
            }
            return [...prevState, slot];
          });
        }}
        style={{
          color: getTextColor(slot.shift.color),
          backgroundColor: `${slot.shift.color}`,
        }}
        className={`${styles['slot']}  ${selectedClass}`}
      >
        <LazyTooltip
          title={
            slot.shift.isOperational
              ? `
          משמרת
          ${slot.shift.startTime + '-' + slot.shift.endTime}
          `
              : slot.shift.startTime + '-' + slot.shift.endTime
          }
        >
          <div
            className={styles['square-slot']}
            style={{
              backgroundColor: `${getTextColor(slot.shift.color) === 'black' ? brightenColor(slot.shift.color, -20) : getTextColor(slot.shift.color)}`,
            }}
          >
            {slot.shift.isOperational && (
              <img src={OperationalStarIcon} width={15} alt="star" />
            )}
          </div>
        </LazyTooltip>
        <div className={styles['shift-title']}>
          {' '}
          {slot.shift.title.length <= 16 ? (
            slot.shift.title
          ) : (
            <LazyTooltip
              title={
                <div
                  style={{
                    direction: 'rtl',
                    textAlign: 'right',
                  }}
                >
                  {slot.shift.title}
                </div>
              }
            >
              <>{slot.shift.title.substring(0, 16) + '...'}</>
            </LazyTooltip>
          )}
        </div>

        {staffing != null && (
          <LazyTooltip title={`דרוש: ${staffing} | משובצים: ${assignedCount}`}>
            <div
              className={`${styles['staffing-badge']} ${
                assignedCount < staffing
                  ? styles['staffing-under']
                  : assignedCount === staffing
                    ? styles['staffing-exact']
                    : styles['staffing-over']
              }`}
            >
              {assignedCount}/{staffing}
            </div>
          </LazyTooltip>
        )}
      </div>

      {isInCard && canEdit && (
        (slot.shift.nonRecurring ||
          slot.shift.type === 'absence' ||
          slot.shift.type === 'chore') && (
          <LazyTooltip color="gray" title="הסרה מהשיבוץ">
            <div
              className={styles['Xbtn']}
              onClick={(e) => HandleXBtnClick(e, slot)}
            >
              <CloseOutlined />
            </div>
          </LazyTooltip>
        ))}

      <div className={styles['user-of-shift']}>
        {userCount > 0 ? (
          (slot.users ?? []).map((user: PopulateUser) => (
            <UserCard
              user={user}
              slot={slot}
              userInAbsenced={
                type !== 'absence' &&
                absenceByUserDay.get(userDayKey(user._id, slot.date))
              }
              userInChore={choreByUserDay.get(userDayKey(user._id, slot.date))}
            />
          ))
        ) : (
          <div className={styles['empty-shift']}>
            <span>אין עדיין שיבוצים למשמרת זו</span>
            <span>(*יש לגרור משתמשים)</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default observer(ShiftCard);
