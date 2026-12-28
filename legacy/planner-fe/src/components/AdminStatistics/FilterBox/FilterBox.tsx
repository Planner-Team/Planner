import React, { useEffect, useState } from 'react';
import style from './FilterBox.module.css';
import SideFilter from './SideFilter/SideFilter';
import DepartmentPull from './DepartmentPull/DepartmentPull';
import { Department, Team, User } from '../../../utils/types';
import { observer } from 'mobx-react';
import { useAppState } from '../../../state/appState';
import { autorun } from 'mobx';

const FilterBox = observer(
  ({
    selectedKeys,
    setSelectedKeys,
    setSelectedUsers,
  }: {
    selectedKeys: { key: string; obj: Team | Department }[];
    setSelectedKeys: React.Dispatch<
      React.SetStateAction<{ key: string; obj: Team | Department }[]>
    >;
    setSelectedUsers: React.Dispatch<React.SetStateAction<User[]>>;
  }) => {
    const [isSelectedAll, setIsSelectedAll] = useState<{
      halfChanged: boolean;
      fullChanged: boolean;
    }>({ halfChanged: true, fullChanged: true });
    const appState = useAppState();

    useEffect(() => {
      const disposer = autorun(() => {
        if (selectedKeys.length === 0 || isSelectedAll.fullChanged) {
          const tempDefaultSelected: { key: string; obj: Team | Department }[] =
            [];
          appState.allDepartments.forEach((department) => {
            const departmentKey = department._id;
            tempDefaultSelected.push({ key: departmentKey, obj: department });
            department.teams?.forEach((team) => {
              const teamKey = team._id;
              tempDefaultSelected.push({ key: teamKey, obj: team });
            });
          });
          setSelectedKeys(tempDefaultSelected);
        }
      });
      return () => disposer();
    }, [isSelectedAll]);
    useEffect(() => {
      if (!isSelectedAll.fullChanged) setSelectedKeys([]);
    }, [isSelectedAll.fullChanged]);
    return (
      <div className={style['wrap']}>
        <SideFilter
          setIsSelectedAll={setIsSelectedAll}
          setSelectedUsers={setSelectedUsers}
          selectedKeys={selectedKeys}
          setSelectedKeys={setSelectedKeys}
        />
        <DepartmentPull
          setSelectedUsers={setSelectedUsers}
          selectedKeys={selectedKeys}
          setSelectedKeys={setSelectedKeys}
          setIsSelectedAll={setIsSelectedAll}
        />
      </div>
    );
  },
);

export default FilterBox;
