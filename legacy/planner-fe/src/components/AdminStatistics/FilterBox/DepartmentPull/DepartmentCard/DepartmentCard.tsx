import React, { useEffect, useState } from 'react';
import { Department, Team, User } from '../../../../../utils/types';
import style from './DepartmentCard.module.css';
import { TeamOutlined } from '@ant-design/icons';
import { Tooltip } from 'antd';
import _ from 'lodash';
import { observer } from 'mobx-react';
import { useAppState } from '../../../../../state/appState';
export interface DepartmentCardProps {
  department: { key: string; obj: Team | Department };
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

const DepartmentCard = observer((props: DepartmentCardProps) => {
  const appState = useAppState();
  const level3Values = ['רמה 3', 'רמה 4', 'רמה 5', 'רמה 6', 'רמה 7'];
  const level4Values = ['רמה 8', 'רמה 9', 'רמה 10', 'רמה 11', 'רמה 12', 'רמה 13', 'רמה 14', 'רמה 15'];
  const [basicUsers, setbasicUsers] = useState<number>(0);
  const [level4Users, setLevel4Users] = useState<number>(0);
  const [level3Users, setLevel3Users] = useState<number>(0);
  const [nonlevelUsers, setNonlevelUsers] = useState<number>(0);
  const checkIfDepartmentIsFullyOrHalfChecked = (
    department: { key: string; obj: Team | Department },
    selectedKeys: { key: string; obj: Team | Department }[],
  ) => {
    const teams = isDepartment(department.obj) ? department.obj.teams || [] : [];
    const selectedTeamKeys = teams?.filter((team) =>
      selectedKeys.some((key) => key.key === team._id),
    );

    return selectedTeamKeys?.length > 0;
  };

  const totalUsers =
    props.department?.obj &&
    'teams' in props.department?.obj &&
    props.department?.obj?.teams
      .flatMap((team) => {
        return team.members;
      })
      .filter(
        (member) =>
          !appState.selectedUsers.find((user) => user._id === member)
            ?.isonCall,
      )
      .filter((member) =>
        appState.selectedUsers
          .find((user) => user._id === member)
          ?.archive.find(
            (item) =>
              'teams' in props.department?.obj &&
              props.department?.obj?.teams
                .map((team) => team._id)
                .includes(item.team) &&
              !item.state,
          ),
      )
      .filter((member, index, array) => array.indexOf(member) === index).length;

  const isDepartment = (obj: Team | Department): obj is Department => 'teams' in obj;

  const [clicked, setClicked] = useState<boolean>(
    !checkIfDepartmentIsFullyOrHalfChecked(props.department, props.selectedKeys),
  );

  const handleToggle = () => {
    const existingSelectedKeys = props.selectedKeys;
    const department = props.department;
    const teams = isDepartment(department.obj) ? department.obj.teams : [];
    props.setSelectedUsers((prevUsers) =>
      prevUsers.filter((user) => {
        return teams.find((team) => {
          return user.teamViewPermissions.includes(team._id);
        });
      }),
    );

    if (
      clicked ===
      checkIfDepartmentIsFullyOrHalfChecked(props.department, props.selectedKeys)
    ) {
      setClicked((prev) => !prev);
      if (clicked) {
        const newSelectedKeys = existingSelectedKeys.filter(
          (key) =>
            key.key !== department.key &&
            !teams.some((team) => team._id === key.key),
        );

        props.setSelectedKeys(newSelectedKeys);
      } else {
        const newSelectedKeys = [
          ...existingSelectedKeys,
          department,
          ...teams.map((team) => ({ key: team._id, obj: team })),
        ];

        props.setSelectedKeys(
          Array.from(
            new Map(newSelectedKeys.map((item) => [item.key, item])).values(),
          ).filter((value) => value !== undefined),
        );
      }
    } else {
      setClicked((prev) => !prev);
      props.setIsSelectedAll((prev) => {
        return { ...prev, halfChanged: !prev.halfChanged };
      });
      if (clicked) {
        const newSelectedKeys = existingSelectedKeys.filter(
          (key) =>
            key.key !== department.key &&
            !teams.some((team) => team._id === key.key),
        );

        props.setSelectedKeys(newSelectedKeys);
      } else {
        const newSelectedKeys = [
          ...existingSelectedKeys,
          department,
          ...teams.map((team) => ({ key: team._id, obj: team })),
        ];

        props.setSelectedKeys(
          Array.from(
            new Map(newSelectedKeys.map((item) => [item.key, item])).values(),
          ).filter((value) => value !== undefined),
        );
      }
    }
  };
  useEffect(() => {
    setbasicUsers(
      () =>
        appState.selectedUsers
          .filter((member) => !member?.isonCall)
          .filter(
            (user) =>
              props.department?.obj &&
              'teams' in props.department?.obj &&
              props.department?.obj?.teams.find(
                (team) =>
                  user.level &&
                  !level3Values.includes(user.level) &&
                  !level4Values.includes(user.level) &&
                  user.teamViewPermissions.includes(team._id),
              ),
          ).length,
    );
    setLevel4Users(
      appState.selectedUsers
        .filter((member) => !member?.isonCall)
        .filter(
          (user) =>
            props.department?.obj &&
            'teams' in props.department?.obj &&
            props.department?.obj?.teams.find(
              (team) =>
                user.level &&
                level4Values.includes(user.level) &&
                user.teamViewPermissions.includes(team._id),
            ),
        ).length,
    );
    setLevel3Users(
      appState.selectedUsers
        .filter((member) => !member?.isonCall)
        .filter(
          (user) =>
            props.department?.obj &&
            'teams' in props.department?.obj &&
            props.department?.obj?.teams.find(
              (team) =>
                user.level &&
                level3Values.includes(user.level) &&
                user.teamViewPermissions.includes(team._id),
            ),
        ).length,
    );
    setNonlevelUsers(
      appState.selectedUsers
        .filter((member) => !member?.isonCall)
        .filter(
          (user) =>
            props.department?.obj &&
            'teams' in props.department?.obj &&
            props.department?.obj?.teams.find(
              (team) =>
                !user.level && user.teamViewPermissions.includes(team._id),
            ),
        ).length,
    );
  }, [props.department]);

  useEffect(() => {
    if (
      clicked !==
      checkIfDepartmentIsFullyOrHalfChecked(props.department, props.selectedKeys)
    ) {
      setClicked(
        checkIfDepartmentIsFullyOrHalfChecked(props.department, props.selectedKeys),
      );
    }
  }, [props.selectedKeys]);

  return (
    <div
      className={style['wrap']}
      onClick={handleToggle}
      style={{
        cursor: 'pointer',
        backgroundColor: clicked ? 'white' : 'rgb(236, 233, 233)',
      }}
    >
      <div style={{ fontSize: '1.2rem', fontWeight: 'bolder' }}>
        {props.department?.obj?.name}
      </div>
      <div>
        :
        <br />
        {'teams' in props.department?.obj && props.department?.obj?.subject}
      </div>
      <Tooltip
        rootClassName={style['tooltip']}
        color="gray"
        title={() => {
          return (
            <div className={style['users-per-level-container']}>
              <div className={style['users-per-level-card']}>
                <div style={{ direction: 'rtl', width: '50%' }}>
                  {level4Users} 
                </div>
                <div
                  style={{
                    background: 'rgb(115, 194, 113)',
                    width: '1.5vw',
                    height: '2.5vh',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <TeamOutlined style={{ color: 'white', fontSize: '1rem' }} />
                </div>
              </div>{' '}
              <div className={style['users-per-level-card']}>
                <div style={{ direction: 'rtl', width: '50%' }}>
                  {level3Users} 
                </div>
                <div
                  style={{
                    background: 'rgb(255, 100, 152)',
                    width: '1.5vw',
                    height: '2.5vh',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <TeamOutlined style={{ color: 'white', fontSize: '1rem' }} />
                </div>
              </div>{' '}
              <div className={style['users-per-level-card']}>
                {' '}
                <div style={{ direction: 'rtl', width: '50%' }}>
                  {basicUsers} עובדים
                </div>
                <div
                  style={{
                    background: 'rgb(100, 193, 255)',
                    width: '1.5vw',
                    height: '2.5vh',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <TeamOutlined style={{ color: 'white', fontSize: '1rem' }} />
                </div>
              </div>
              <div className={style['users-per-level-card']}>
                <div style={{ direction: 'rtl', width: '50%' }}>
                  {nonlevelUsers} לא מזוהה
                </div>
                <div
                  style={{
                    background: 'rgb(255, 63, 63)',
                    width: '1.5vw',
                    height: '2.5vh',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <TeamOutlined style={{ color: 'white', fontSize: '1rem' }} />
                </div>
              </div>{' '}
            </div>
          );
        }}
      >
        <div
          style={{
            background: 'white',
            width: '6vw',
            height: '4vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-evenly',
            backgroundColor: clicked ? 'white' : 'rgb(236, 233, 233)',
            border: '1px solid rgb(236, 233, 233)',
            borderRadius: '10px',
            padding: '0.2rem',
          }}
        >
          <div
            style={{
              background: 'rgb(69, 106, 228)',
              width: '1.5vw',
              height: '2.5vh',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <TeamOutlined style={{ color: 'white', fontSize: '1rem' }} />
          </div>
          <div style={{ fontSize: '0.7rem' }}>{totalUsers} עובדים</div>
        </div>
      </Tooltip>
    </div>
  );
});

export default DepartmentCard;
