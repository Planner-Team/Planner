import { Button, Input, Radio } from 'antd';
import { useAppState } from '../../state/appState';
import {
  PopulatedSlot,
  PopulateSlot,
  Shift,
  ShiftTypes,
  Slot,
  User,
} from '../../utils/types';
import styles from './DepartmentTable.module.css';
import UserCardComponent from './UserCardComponent';
import UserStatusCardComponent from './UserStatusCardComponent ';
import { useEffect, useMemo, useState } from 'react';

const PopoverContentComponent = ({
  isSlot,
  shift,
  teamToDispaly,
  matchingSlots,
  searchTerm,
  setSearchTerm,
  createSlot,
  actionOnUserToShift,
  date,
  matchingSlotsWithFilterToShift,
}) => {
  const appState = useAppState();

  const [selectedTeamId, setSelectedTeamId] = useState(teamToDispaly[0]._id);
  const [selectedTeam, setSelectedTeam] = useState(teamToDispaly[0]);
  const [usersToShow, setUsersToShow] = useState<User[]>([]);
  const [foundUserExistsInSlotArray, setFoundUserExistsInSlotArray] =
    useState<any>([]);
  const [anyTypeOfslotsWithUserArray, setAnyTypeOfslotsWithUserArray] =
    useState<any>([]);

  const objectMap = new Map(teamToDispaly.map((team) => [team._id, team]));

  const getSlotStatus = (user: User, slots: [PopulateSlot], shift: Shift) => {
    const userSlots = slots.filter((slot) =>
      slot?.users?.some((userInSlot) => userInSlot._id === user._id),
    );

    const hasSlotButNotInShift =
      userSlots?.length > 0 &&
      !userSlots.some((slot) => slot.shift?._id === shift?._id);
    const hasSlotInShift = userSlots.some(
      (slot) => slot.shift?._id === shift?._id,
    );

    return {
      hasSlotButNotInShift,
      hasSlotInShift,
    };
  };

  const getUserColor = (user: User, slots, shift: Shift) => {
    const slotStatus = getSlotStatus(user, slots, shift);
    return slotStatus.hasSlotButNotInShift
      ? 'rgb(255, 136, 0)'
      : slotStatus.hasSlotInShift
        ? '#FC523E'
        : '#44C7A5';
  };

  const getUsersCountFromColor = (
    color: string,
    users: User[],
    slots,
    shift: Shift,
  ) => {
    let count = 0;
    for (const user of users) {
      const userColor = getUserColor(user, slots, shift);
      if (userColor === color) {
        count++;
      }
    }
    return count;
  };

  const handleChange = (e: any) => {
    setSelectedTeamId(e.target.value);
    const selectedObject = objectMap.get(e.target.value);
    setSelectedTeam(selectedObject);
  };

  useEffect(() => {
    const foundUserExistsInSlotArrayTemp: any = [];
    const anyTypeOfslotsWithUserArrayTemp: any = new Set();

    usersToShow.forEach((user: User) => {
      const foundUserExistsInSlot = matchingSlotsWithFilterToShift
        .filter((slot: PopulatedSlot) =>
          slot?.users?.some((userS) => userS._id === user._id),
        )
        .filter((item) => {
          return item.shift._id === shift._id;
        });

      const seenIds = new Set();
      const uniqueSlotsWithUser = matchingSlots.filter((slot: PopulatedSlot) => {
        if (slot?.users?.some((userInSlot) => userInSlot._id === user._id)) {
          if (!seenIds.has(slot._id)) {
            seenIds.add(slot._id);
            return true;
          }
        }
        return false;
      });

      foundUserExistsInSlotArrayTemp.push(foundUserExistsInSlot);
      anyTypeOfslotsWithUserArrayTemp.add(uniqueSlotsWithUser);
    });

    setFoundUserExistsInSlotArray(foundUserExistsInSlotArrayTemp);
    setAnyTypeOfslotsWithUserArray(Array.from(anyTypeOfslotsWithUserArrayTemp));
  }, [usersToShow, matchingSlotsWithFilterToShift, matchingSlots]);

  useEffect(() => {
    const users = selectedTeam?.members
      .filter((user: User) => {
        const username = user.name?.toLowerCase();
        const search = searchTerm?.toLowerCase();
        return username?.includes(search);
      })
      .filter((user) => {
        if (user.isonCall) {
          let test = user.activeDates.filter((active) => {
            return active.team === appState.activeTeamId;
          });

          if (
            test[0]?.date.some((dateA) => {
              return (
                new Date(new Date(dateA).setHours(0, 0, 0, 0)).getTime() ===
                new Date(date.setHours(0)).getTime()
              );
            })
          ) {
            return true;
          } else return false;
        } else return true;
      })
      .filter((user) => user.role === 'readonly' || user.role === 'teamLead');

    setUsersToShow(users);
  }, [selectedTeam]);

  return (
    <div style={{ height: '100%', direction: 'rtl', borderRadius: 20 }}>
      <div className={styles['inputContainer']}>
        <Input
          className={styles['input']}
          style={{ borderRadius: 20 }}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="חפש משתמש :"
        />
        <Radio.Group value={selectedTeamId} onChange={handleChange}>
          {teamToDispaly.map((team) => {
            return (
              <Radio.Button key={team._id} value={team._id}>
                {team.name}
              </Radio.Button>
            );
          })}
        </Radio.Group>
      </div>
      <div
        style={{
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        <div style={{ width: '100%', padding: 3 }}>
          <label style={{ color: 'white' }}>סיכום מצב</label>
        </div>
        <div className={styles['user-card-container']}>
          <div
            className={styles['user-card']}
            style={{ background: '#44C7A5', color: 'white' }}
          >
            {getUsersCountFromColor(
              '#44C7A5',
              usersToShow,
              matchingSlots,
              shift,
            )}{' '}
            <br /> לא משובץ
          </div>
          <div
            className={styles['user-card']}
            style={{ background: '#FC523E', color: 'white' }}
          >
            {getUsersCountFromColor(
              '#FC523E',
              usersToShow,
              matchingSlots,
              shift,
            )}{' '}
            <br />
            משובץ
          </div>
          <div
            className={styles['user-card']}
            style={{ background: 'rgb(255, 136, 0)', color: 'white' }}
          >
            {getUsersCountFromColor(
              'rgb(255, 136, 0)',
              usersToShow,
              matchingSlots,
              shift,
            )}{' '}
            <br />
            משובץ חלקית
          </div>
        </div>
        <div style={{ width: '100%', padding: 3 }}>
          <label style={{ color: 'white' }}>עובדים בצוות</label>
        </div>
      </div>

      <div className={styles['user-status-card-container']}>
        {usersToShow.map((user: User, index: number) => {
          return (
            <UserStatusCardComponent
              user={user}
              foundUserExistsInSlot={foundUserExistsInSlotArray[index]}
              anyTypeOfslotsWithUser={anyTypeOfslotsWithUserArray[index]}
              shift={shift}
              isSlot={isSlot}
              actionOnUserToShift={actionOnUserToShift}
              createSlot={createSlot}
              teamToDispaly={teamToDispaly}
              matchingSlots={matchingSlots}
              date={date}
              getSlotStatus={getSlotStatus}
            />
          );
        })}
      </div>
    </div>
  );
};
export default PopoverContentComponent;
