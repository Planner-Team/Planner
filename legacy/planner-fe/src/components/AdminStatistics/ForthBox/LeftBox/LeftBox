import React, { useEffect, useState } from 'react';
import style from './LeftBox.module.css';
import dayjs, { Dayjs } from 'dayjs';
import { Department, Team } from '../../../../utils/types';
import { observer } from 'mobx-react';
import { useAppState } from '../../../../state/appState';
import { jobs, topColors } from '../../ThirdBox/RightBox/RightBox';
import { Empty } from 'antd';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';

export type ForthBoxChildProps = {
  fatherDate: Dayjs;
  selectedKeys: { key: string; obj: Team | Department }[];
};

const LeftBox = observer((props: ForthBoxChildProps) => {
  const appState = useAppState();

  const [pieData, setPieData] = useState<
    {
      name: string;
      value: number;
    }[]
  >([]);

  useEffect(() => {
    if (appState.allDepartments.length > 0 && appState.selectedUsers.length > 0) {
      const userCounts: { [key: string]: Set<string> } = {};

      appState.allDepartments.forEach((department) => {
        userCounts[department._id] = new Set();
      });

      appState.selectedUsers.forEach((user) => {
        if (user.isonCall) {
          const department = appState.allDepartments.find((department) => {
            return department.teams.some((team) =>
              user.teamViewPermissions
                .map((e) => e.toString())
                .includes(team._id),
            );
          });
          if (department) {
            user.activeDates.forEach((activeDate) => {
              if (
                props.selectedKeys.some((key) => key.key === activeDate.team)
              ) {
                if (
                  activeDate.date.some((date) =>
                    dayjs(date).isSame(props.fatherDate, 'month'),
                  )
                ) {
                  userCounts[department._id].add(user._id.toString());
                }
              }
            });
          }
        }
      });

      const result = Object.keys(userCounts).map((departmentId) => {
        const department = appState.allDepartments.find(
          (department) => department._id === departmentId,
        );
        return {
          name: department ? department.name : '',
          value: userCounts[departmentId].size,
        };
      });
      setPieData(result);
    } else if (appState.allDepartments.length > 0) {
      const result = appState.allDepartments.map((department) => {
        return {
          name: department.name,
          value: 0,
        };
      });
      setPieData(result);
    }
  }, [
    JSON.stringify(appState.selectedUsers),
    JSON.stringify(appState.allDepartments),
    props.fatherDate,
    props.selectedKeys,
  ]);

  return (
    <div className={style['wrap']} style={{borderTop:`3px solid ${topColors[Math.floor(Math.random() * 10)]}`}}>
      <div className={style['cake-wrap']}>
        <div>
          <div>
            <p style={{ fontWeight: '800',fontSize:".9rem" }}>סה"כ onCall</p>
          </div>
          <div className={style['detailsClass']}>
            <ul style={{ margin: 0,marginTop:0}}>
              {pieData.map((entry, index) => (
                <li
                  className={style['liBulletClass']}
                  key={index}
                  style={{ color: jobs[index % jobs.length].color }}
                >
                  <div style={{ whiteSpace: 'nowrap' }}>
                    {entry.name}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className={style['cake']}>
          {pieData.length === 0 ||
          pieData.every((entry) => entry.value === 0) ? (
            <Empty style={{ marginTop: '5vh', marginRight: '7vw' }} />
          ) : (
            <ResponsiveContainer width="60%" height="100%">
              <PieChart className={style['pie']} key={JSON.stringify(pieData)}>
                <Pie
                  style={{ outline: 'none' }}
                  dataKey={'value'}
                  isAnimationActive={true}
                  data={pieData}
                  cx={'30%'}
                  cy={'55%'}
                  innerRadius={'50%'}
                  outerRadius={'90%'}
                  fill={'#8884d8'}
                >
                  {pieData?.map((_, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={jobs[index % jobs.length].color}
                    />
                  ))}
                </Pie>
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (active && payload && payload.length) {
                      const total = pieData.reduce(
                        (acc, curr) => acc + curr.value,
                        0,
                      );
                      const percentage =
                        (payload[0].payload.value / total) * 100;
                      return (
                        <div
                          style={{
                            backgroundColor: '#fff',
                            border: '1px solid #ccc',
                            padding: '5px',
                          }}
                        >
                          <p>
                            {payload[0].name}: {payload[0].value} (
                            {percentage.toFixed(2)}%)
                          </p>
                        </div>
                      );
                    }

                    return null;
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
});

export default LeftBox;
