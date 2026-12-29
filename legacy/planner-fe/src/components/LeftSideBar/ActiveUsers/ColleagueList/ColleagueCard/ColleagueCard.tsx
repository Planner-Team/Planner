import React, { useState } from 'react';
import Styles from './ColleagueCard.module.css';
import { Badge, Checkbox, ConfigProvider, Tooltip } from 'antd';
import { DragOutlined } from '@ant-design/icons';
import { observer } from 'mobx-react';
import { PopulateUser, UsersInSlot } from '../../../../../utils/types';
import { useAppState } from '../../../../../state/appState';
import Photo from '../../../../../utils/Photo';

export type ColleagueFilterMode = 'selection' | 'filter' | 'none';

interface ColleagueCardProps {
  colleagueDisplay: PopulateUser;
  // assignment routes render the draggable card; everywhere else the card
  // doubles as a selection row (checkboxes feed appState.selectedUsers)
  draggable?: boolean;
  index?: number;
  setSelectedIndexes?: React.Dispatch<React.SetStateAction<number[] | null>>;
  selectedIndexes?: number[] | null;
  userInAbsenced?: UsersInSlot[];
  userInChore?: UsersInSlot[];
  userInShift?: UsersInSlot[];
  // 'selection' → statistics page: checking picks who the stats cover
  //               (appState.selectedUsers)
  // 'filter'    → home page: checking is the display filter
  //               (appState.filteredUsers → includeUsernames on the slots request)
  // 'none'      → the page shows a per-user table (excel etc.); filtering by a
  //               colleague has no meaning there, so there is no checkbox and
  //               the row is not clickable
  mode?: ColleagueFilterMode;
  // draggable cards on assignment routes also expose the display filter
  filterable?: boolean;
}

const NO_ITEMS: UsersInSlot[] = [];

const ColleagueCard: React.FC<ColleagueCardProps> = observer(
  ({
    colleagueDisplay,
    draggable = false,
    index,
    setSelectedIndexes,
    selectedIndexes,
    userInAbsenced = NO_ITEMS,
    userInChore = NO_ITEMS,
    userInShift = NO_ITEMS,
    mode = 'none',
    filterable = false,
  }) => {
    const appState = useAppState();
    const [isInCard, setIsInCard] = useState<boolean>(false);

    // Statistics uses the checkboxes to pick who the stats cover.
    // Everywhere else (the home page) a checked colleague IS the display
    // filter: appState.filteredUsers drives includeUsernames on the slots
    // request and the byUser row filter.
    const isFilteredByColleague = (appState.filteredUsers ?? []).some(
      (u) => u.username === colleagueDisplay.username,
    );

    const checked =
      mode === 'selection'
        ? !!selectedIndexes?.includes(index ?? -1)
        : mode === 'filter'
          ? isFilteredByColleague
          : false;

    const handleToggle = () => {
      if (draggable) return;

      if (mode === 'filter') {
        appState.filteredUsers = isFilteredByColleague
          ? appState.filteredUsers.filter(
              (u) => u.username !== colleagueDisplay.username,
            )
          : [...(appState.filteredUsers ?? []), colleagueDisplay];
        return;
      }

      if (mode !== 'selection') return;

      if (index === undefined || !setSelectedIndexes) return;
      const isIncluded = selectedIndexes?.includes(index);
      const userId = colleagueDisplay._id?.toString();

      if (isIncluded) {
        // מסיר מהסימון
        setSelectedIndexes((prev) =>
          prev ? prev.filter((value) => value !== index) : prev,
        );
        appState.selectedUsers = (appState.selectedUsers ?? []).filter(
          (u: any) => u._id?.toString() !== userId,
        );
      } else {
        setSelectedIndexes((prev) => (prev ? [...prev, index] : [index]));

        const exists = (appState.selectedUsers ?? []).some(
          (u: any) => u._id?.toString() === userId,
        );
        if (!exists) {
          appState.selectedUsers = [
            ...(appState.selectedUsers ?? []),
            colleagueDisplay,
          ];
        }
      }
    };

    const nameNode =
      colleagueDisplay.name.length > 25 ? (
        <Tooltip
          title={
            <div style={{ direction: 'rtl', textAlign: 'right' }}>
              {colleagueDisplay.name}
            </div>
          }
          placement="top"
        >
          {colleagueDisplay.name.trim().length > 25
            ? colleagueDisplay.name.slice(0, 25) + '...'
            : colleagueDisplay.name}
        </Tooltip>
      ) : (
        colleagueDisplay.name
      );

    const getSideInfo = () => {
      const total =
        userInAbsenced.length + userInChore.length + userInShift.length;

      if (userInAbsenced.length > 0) {
        return (
          <span
            style={{
              color: 'red',
              fontSize: '9px',
              width: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-end',
            }}
          >
            {userInAbsenced[0].title}
          </span>
        );
      } else if (total === 0) {
        return (
          <Badge
            style={{
              fontWeight: 400,
              fontSize: '9px',
              width: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-end',
            }}
            status={'default'}
            text={
              <span
                style={{
                  fontWeight: 400,
                  fontSize: '10px',
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                ללא שיבוצים
              </span>
            }
          />
        );
      } else if (total === 1 || total === 2) {
        return (
          <Badge
            style={{
              fontWeight: 400,
              fontSize: '9px',
              width: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-end',
            }}
            status={'success'}
            text={
              <span
                style={{
                  fontWeight: 400,
                  fontSize: '10px',
                  display: 'flex',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                }}
              >
                {[
                  ...userInShift.slice(0, 2),
                  ...userInChore.slice(0, 2),
                  ...userInAbsenced.slice(0, 2),
                ].map((item, index) => (
                  <span style={{ width: '100%' }} key={index}>
                    {item.title}
                  </span>
                ))}
              </span>
            }
          />
        );
      } else {
        return (
          <Badge
            style={{
              fontWeight: 400,
              fontSize: '10px',
              width: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-end',
            }}
            status={'success'}
            text={
              <span
                style={{
                  fontSize: '10px',
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'flex-end',
                }}
              >
                {total + ' שיבוצים'}
              </span>
            }
          />
        );
      }
    };

    if (draggable) {
      return (
        <div
          onMouseEnter={() => setIsInCard(true)}
          onMouseLeave={() => setIsInCard(false)}
          draggable
          className={Styles.dragContainer}
          onDragStart={(e) => {
            e.dataTransfer.setData(
              'text/plain',
              JSON.stringify({
                user: colleagueDisplay,
                type: 'shift',
                from: 'userCard',
              }),
            );
          }}
        >
          {filterable && (
            <ConfigProvider
              theme={{
                token: {
                  colorPrimary: '#26bfbf',
                },
              }}
            >
              <span
                className={Styles.checkbox}
                onMouseDown={(e) => e.stopPropagation()}
                onClick={(e) => e.stopPropagation()}
              >
                <Checkbox
                  checked={isFilteredByColleague}
                  onChange={() => {
                    appState.filteredUsers = isFilteredByColleague
                      ? appState.filteredUsers.filter(
                          (u) => u.username !== colleagueDisplay.username,
                        )
                      : [...(appState.filteredUsers ?? []), colleagueDisplay];
                  }}
                />
              </span>
            </ConfigProvider>
          )}
          <div className={Styles.dragBox}>
            <Photo
              big={true}
              workId={colleagueDisplay.workId}
              username={colleagueDisplay.username}
              name={colleagueDisplay.name}
            />
            <div className={Styles.name}>{nameNode}</div>
            {colleagueDisplay.role === 'teamLead' && <span>👑</span>}
          </div>
          {isInCard ? (
            <div className={Styles.drag}>
              <div className={Styles.dragText}>גרור לשיבוץ</div>
              <DragOutlined />
            </div>
          ) : (
            getSideInfo()
          )}
        </div>
      );
    }

    const selectable = mode !== 'none';

    return (
      <div
        className={`${Styles.container} ${
          selectable ? '' : Styles.containerStatic
        }`}
        onClick={selectable ? handleToggle : undefined}
      >
        {selectable && (
          <ConfigProvider
            theme={{
              token: {
                colorPrimary: '#26bfbf',
              },
            }}
          >
            <Checkbox checked={checked} />
          </ConfigProvider>
        )}

        <div className={Styles.circleImage}>
          <Photo
            big={true}
            workId={colleagueDisplay.workId}
            username={colleagueDisplay.username}
            name={colleagueDisplay.name}
          />
        </div>

        <div className={Styles.box}>
          <div className={Styles.name}>{nameNode}</div>
          {colleagueDisplay.role === 'teamLead' && (
            <span style={{ marginRight: '2.5vw' }}>👑</span>
          )}
        </div>
      </div>
    );
  },
);

export default ColleagueCard;
