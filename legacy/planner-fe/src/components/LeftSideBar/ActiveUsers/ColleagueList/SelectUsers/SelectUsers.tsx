import React, { useEffect } from 'react';
import Styles from './SelectUsers.module.css';
import { Checkbox } from 'antd';
import { User } from '../../../../../utils/types';
import { observer } from 'mobx-react';
import { useAppState } from '../../../../../state/appState';
import Photo from '../../../../../utils/Photo';
interface CollegueDisplayProps {
  index: number;
  setSelectedIndexes: React.Dispatch<React.SetStateAction<number[] | null>>;
  colleagueDisplay: User;
  selectedIndexes: number[] | null;
}
const SelectUsers: React.FC<CollegueDisplayProps> = observer(
  ({ colleagueDisplay, index, setSelectedIndexes, selectedIndexes }) => {
    const appState = useAppState();

    return (
      <div
        className={
          selectedIndexes?.includes(index)
            ? Styles['container_clicked']
            : Styles.container
        }
        onClick={() => {
          const isIncluded = selectedIndexes?.includes(index);
          if (isIncluded) {
            setSelectedIndexes((prevSelectedIndexes) => {
              if (prevSelectedIndexes) {
                return prevSelectedIndexes.filter((value) => value !== index);
              } else {
                return prevSelectedIndexes;
              }
            });
            appState.selectedUsers = appState.selectedUsers.filter(
              (value) => value !== colleagueDisplay,
            );
          } else {
            setSelectedIndexes((prevSelectedIndexes) => {
              if (prevSelectedIndexes) return [...prevSelectedIndexes, index];
              else return [index];
            });
            appState.selectedUsers.push(colleagueDisplay);
          }
        }}
      >
        <Checkbox checked={selectedIndexes?.includes(index)} />
        <Photo
          big={false}
          workId={colleagueDisplay.workId}
          username={colleagueDisplay.username}
          name={colleagueDisplay.name}
        />
        <div className={Styles.box}>
          <div className={Styles.name}>{colleagueDisplay.name}</div>
          <div className={Styles.userName}>{colleagueDisplay.username}</div>
        </div>
      </div>
    );
  },
);

export default SelectUsers;
