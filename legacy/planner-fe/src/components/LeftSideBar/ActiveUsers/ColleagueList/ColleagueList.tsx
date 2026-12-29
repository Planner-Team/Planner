import React, { useEffect, useState } from 'react';
import Styles from './ColleagueList.module.css';
import { observer } from 'mobx-react';
import { useAppState } from '../../../../state/appState';
import { useLocation } from 'react-router-dom';
import { PopulateUser } from '../../../../utils/types';
import ColleagueCard, {
  ColleagueFilterMode,
} from './ColleagueCard/ColleagueCard';

const ASSIGN_ROUTES = [
  '/protected/shifts',
  '/taskAssigner/chores',
  '/protected/absence',
];

interface CollegueListProps {
  activeUsers: PopulateUser[];
  title: string;
  style: string;
}

const ColleagueList: React.FC<CollegueListProps> = observer(
  ({ activeUsers, title, style }) => {
    const appState = useAppState();
    const [selectedIndexes, setSelectedIndexes] = useState<number[] | null>([]);

    const location = useLocation();

    // Statistics → the checkboxes pick who the stats cover (selectedUsers).
    // Home page → the checkboxes are the display filter (filteredUsers).
    // Per-user tables (excel etc.) → filtering by a colleague has no meaning,
    // so the rows are display-only. Assignment pages render the draggable card
    // instead, which has its own filter checkbox.
    const isStatisticsPage = /\/protected\/statistics$/i.test(
      location.pathname,
    );
    const isHomePage =
      location.pathname === '/' || location.pathname === '/protected/mainpage';
    const displayMode: ColleagueFilterMode = isStatisticsPage
      ? 'selection'
      : isHomePage
        ? 'filter'
        : 'none';
    const isAssignRoute = ASSIGN_ROUTES.includes(location.pathname);

    useEffect(() => {
      if (isStatisticsPage) {
        const newSelectedIndexes: number[] = [];
        activeUsers?.forEach((_, index) => {
          newSelectedIndexes.push(index);
        });
        setSelectedIndexes(newSelectedIndexes);
      } else {
        setSelectedIndexes([]);
        appState.selectedUsers = [];
      }
    }, [location.pathname, isStatisticsPage, appState.activeTeamUsers]);

    // The colleague filter only lives for as long as its page is open. It is
    // deliberately cleared on navigation only (not when activeTeamUsers
    // refreshes), otherwise any user update would drop the filter.
    useEffect(() => {
      return () => {
        if (appState.filteredUsers.length > 0) {
          appState.filteredUsers = [];
        }
      };
    }, [location.pathname]);

    useEffect(() => {
      if (!isStatisticsPage) return;

      const selected = activeUsers.filter((_, i) =>
        selectedIndexes?.includes(i),
      );

      const selectedIds = new Set(selected.map((u: any) => u._id.toString()));
      const activeUserIds = new Set(activeUsers.map((u: any) => u._id.toString()));

      const filtered = (appState.selectedUsers ?? []).filter((u: any) => {
        const id = u._id?.toString();
        if (activeUserIds.has(id)) {
          return selectedIds.has(id);
        }
        return true; 
      });

      const currentIds = new Set(filtered.map((u: any) => u._id?.toString()));
      const toAdd = selected.filter(
        (u: any) => !currentIds.has(u._id?.toString()),
      );

      appState.selectedUsers = [...filtered, ...toAdd];
    }, [selectedIndexes, activeUsers, isStatisticsPage]);

    return (
      <div className={Styles.colleagueListWrapper}>
        <div className={Styles.p}>
          <span>{title}</span>
          <span>({activeUsers?.length})</span>
        </div>

        <div className={`${Styles.wrapper} ${activeUsers?.length === 0 ? Styles.emptyWrapper : ''}`}>
          <div
            className={
              style === 'basic'
                ? `${Styles.ListContainer} ${activeUsers?.length === 0 ? Styles.emptyList : ''}`
                : `${Styles.ListContainerMil} ${activeUsers?.length === 0 ? Styles.emptyList : ''}`
            }
          >
            <div className={Styles.ListContentContainer}>
              {activeUsers?.map((activeUser, index) => {
                if (isAssignRoute) {
                  return (
                    <ColleagueCard
                      key={index}
                      colleagueDisplay={activeUser}
                      draggable
                      filterable
                      userInAbsenced={appState.usersInAbsence.filter(
                        (userInAbsence) => {
                          return (
                            userInAbsence.usersId.includes(activeUser._id) &&
                            userInAbsence.date === appState.selectedDate?.toString()
                          );
                        },
                      )}
                      userInChore={appState.usersInChore.filter(
                        (userInChore) => {
                          return (
                            userInChore.usersId.includes(activeUser._id) &&
                            new Date(userInChore.date).getDate() ===
                              appState.selectedDate?.getDate()
                          );
                        },
                      )}
                      userInShift={appState.usersInShift.filter(
                        (userInShift) =>
                          userInShift.usersId.includes(activeUser._id) &&
                          new Date(userInShift.date).getDate() ===
                            appState.selectedDate?.getDate(),
                      )}
                    />
                  );
                }

                return (
                  <ColleagueCard
                    key={index}
                    index={index}
                    colleagueDisplay={activeUser}
                    setSelectedIndexes={setSelectedIndexes}
                    selectedIndexes={selectedIndexes}
                    mode={displayMode}
                  />
                );
              })}
              {activeUsers?.length === 0 && (
                <div className={Styles.emptyBox}>אין {title}</div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  },
);

export default ColleagueList;