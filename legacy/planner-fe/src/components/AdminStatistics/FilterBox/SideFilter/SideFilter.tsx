import React, { useEffect, useState } from 'react';
import style from './SideFilter.module.css';
import { observer } from 'mobx-react';
import { useAppState } from '../../../../state/appState';
import { Department, Team, User } from '../../../../utils/types';
import { Button, Checkbox, ConfigProvider, Tree } from 'antd';
import he_IL from 'antd/lib/locale/he_IL';
import './index.css';
import _ from 'lodash';

export interface FilterChildrenProps {
  selectedKeys: { key: string; obj: Team | Department }[];
  setSelectedKeys: React.Dispatch<
    React.SetStateAction<{ key: string; obj: Team | Department }[]>
  >;
  setSelectedUsers: React.Dispatch<React.SetStateAction<User[]>>;
  setIsSelectedAll: React.Dispatch<
    React.SetStateAction<{
      halfChanged: boolean;
      fullChanged: boolean;
    }>
  >;
}

const SideFilter = observer((props: FilterChildrenProps) => {
  const appState = useAppState();

  const [treeData, setTreeData] = useState<
    {
      title: string;
      value: string;
      key: string;
      selectable: boolean;
      children: {
        title: string;
        value: string;
        key: string;
        selectable: boolean;
      }[];
    }[]
  >([]);

  useEffect(() => {
    if (props.selectedKeys.length > 0) {
      const arr = appState.allDepartments.map((department) => {
        const departmentKey = department._id;
        return {
          title: department.name + ' - ' + department.subject,
          value: department.name,
          key: departmentKey,
          selectable: false,
          children: department.teams?.map((team) => {
            const teamKey = team._id;
            return {
              title: team.name,
              value: team.name,
              key: teamKey,
              selectable: false,
            };
          }),
        };
      });
      setTreeData(arr);
    }
  }, [props.selectedKeys]);

  const handleChange = (checkedKeys: any, info: any) => {
    const key = info.node.key;

    let newSelectedKeys = [...props.selectedKeys];

    if (checkedKeys.checked.includes(key)) {
      if (!newSelectedKeys.some((element) => element.key === key)) {
        const department = appState.allDepartments.find((mol) => mol._id === key);
        const team = appState.allDepartments
          .flatMap((mol) => mol.teams)
          .find((team) => team._id === key);

        if (department) {
          newSelectedKeys.push({ key: key, obj: department! });
          department?.teams?.forEach((t) => {
            if (!newSelectedKeys.some((element) => element.key === t._id)) {
              newSelectedKeys.push({ key: t._id, obj: t });
            }
          });
        } else if (team) {
          newSelectedKeys.push({ key: key, obj: team! });
          const parentDepartment = appState.allDepartments.find((mol) =>
            mol.teams?.some((team) => team._id === key),
          );

          if (parentDepartment) {
            const allTeamsSelected = parentDepartment.teams?.every((team) =>
              newSelectedKeys.some((element) => element.key === team._id),
            );

            if (allTeamsSelected) {
              if (
                !newSelectedKeys.some(
                  (element) => element.key === parentDepartment._id,
                )
              ) {
                newSelectedKeys.push({
                  key: parentDepartment._id,
                  obj: parentDepartment,
                });
              }
            }
          }
        }
      }
    } else {
      const teamsIds = appState.allDepartments
        .find((mol) => mol._id === key)
        ?.teams.map((team) => team._id);

      const ids = teamsIds && teamsIds?.length > 0 ? [key, ...teamsIds] : [key];

      newSelectedKeys = newSelectedKeys.filter(
        (element) => !ids.includes(element.key),
      );

      const parentDepartment =
        ids.length > 1
          ? appState.allDepartments.find((mol) => mol._id === key)
          : appState.allDepartments.find((mol) =>
              mol.teams?.some((team) => team._id === key),
            );
      const teamsOfParentDepartment = parentDepartment?.teams?.map(
        (team) => team._id,
      );

      props.setSelectedUsers((prevUsers) => {
        return prevUsers.filter((user) =>
          teamsIds?.find((id) => user.teamViewPermissions.includes(id)),
        );
      });

      const someTeamsUnchecked = teamsOfParentDepartment?.some(
        (teamId) => !newSelectedKeys.some((element) => element.key === teamId),
      );

      if (someTeamsUnchecked) {
        newSelectedKeys = newSelectedKeys.filter(
          (element) => element.key !== parentDepartment?._id,
        );
      }
    }

    props.setSelectedKeys(newSelectedKeys);
  };

  return (
    <div className={style['wrap']}>
      <div className={style['header']}>פילטור נתונים לפי צישדג</div>
      <div className={style['select-all-container']}>
        <Button
          onClick={(e) => {
            if (props.setIsSelectedAll)
              props.setIsSelectedAll((prev) => {
                return { ...prev, fullChanged: true };
              });
          }}
        >
          בחר הכל
        </Button>

        <Button
          onClick={(e) => {
            if (props.setIsSelectedAll)
              props.setIsSelectedAll((prev) => {
                return { ...prev, fullChanged: false };
              });
          }}
        >
          הסר הכל
        </Button>
      </div>
      <div className={style['mini-header']}>
        ניתן לבחור פילטור עד לרמת הצוותים
      </div>
      <ConfigProvider locale={he_IL} direction="rtl">
        <Tree
          checkable
          checkStrictly
          treeData={treeData}
          checkedKeys={{
            checked: props.selectedKeys.map((e) => e.key),
            halfChecked: treeData
              .filter((department) => {
                const teams = department.children;
                const selectedTeams = teams.filter((team) =>
                  props.selectedKeys.some(
                    (selectedKey) => selectedKey.key === team.key,
                  ),
                );

                return (
                  selectedTeams.length > 0 &&
                  selectedTeams.length < teams.length
                );
              })
              .map((mol) => mol.key),
          }}
          onCheck={(checkedKeys, info) => handleChange(checkedKeys, info)}
          style={{ height: '15vh', overflowY: 'auto' }}
          className={style['list']}
        />
      </ConfigProvider>
    </div>
  );
});

export default SideFilter;
