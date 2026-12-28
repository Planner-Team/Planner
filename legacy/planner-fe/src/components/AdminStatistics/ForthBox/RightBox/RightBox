import React, { useEffect, useState } from 'react';
import style from './RightBox.module.css';
import { ForthBoxChildProps } from '../LeftBox/LeftBox';
import { useAppState } from '../../../../state/appState';
import { observer } from 'mobx-react';
import dayjs from 'dayjs';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { topColors } from '../../ThirdBox/RightBox/RightBox';

interface lineDataInterface {
  day: number;
  onCallUsersAssigned: number;
  onCallUsersNotAssigned: number;
}

const RightBox = observer((props: ForthBoxChildProps) => {
  const appState = useAppState();

  const [lineData, setLineData] = useState<lineDataInterface[]>([
    {
      day: 1,
      onCallUsersAssigned: 0,
      onCallUsersNotAssigned: 0,
    },
  ]);

  useEffect(() => {
    if (
      appState.globalAllSlots.length > 0 &&
      appState.allDepartments.length > 0
    ) {
      const daysInMonth = props?.fatherDate?.daysInMonth();
      const lineData = Array.from({ length: daysInMonth }, (_, i) => {
        const day = i + 1;
        const onCallUsersAssigned = new Set();
        const onCallUsersNotAssigned = new Set();

        appState.globalAllSlots.forEach((slot) => {
          if (
            dayjs(slot?.date).date() === day &&
            props.fatherDate.isSame(dayjs(slot?.date), 'month')
          ) {
            const arr = slot?.shift?.team?.map((t) => t?._id);
            const arr2 = props.selectedKeys.map((s) => s.key);
            if (arr?.find((id) => arr2?.includes(id)) !== undefined) {
              slot.users.forEach((user) => {
                const department = appState.allDepartments.find((department) => {
                  return department.teams.some((team) =>
                    user.teamViewPermissions
                      .map((e) => e.toString())
                      .includes(team._id),
                  );
                });
                if (department && user.isonCall) {
                  user.activeDates.forEach((activeDate) => {
                    if (
                      props.selectedKeys.some(
                        (key) => key.key === activeDate.team,
                      )
                    ) {
                      if (
                        activeDate.date.some(
                          (date) =>
                            dayjs(date).isSame(props.fatherDate, 'month') &&
                            dayjs(date).date() === day,
                        )
                      ) {
                        onCallUsersAssigned.add(user._id.toString());
                      }
                    }
                  });
                }
              });
            }
          }
        });

        appState.allDepartments.forEach(() => {
          appState.selectedUsers.forEach((user) => {
            if (user.isonCall) {
              user.activeDates.forEach((activeDate) => {
                if (
                  props.selectedKeys.some((key) => key.key === activeDate.team)
                ) {
                  if (
                    activeDate.date.some(
                      (date) =>
                        dayjs(date).isSame(props.fatherDate, 'month') &&
                        dayjs(date).date() === day,
                    )
                  ) {
                    let isAssigned = false;
                    appState.globalAllSlots.forEach((slot) => {
                      if (
                        dayjs(slot?.date).date() === day &&
                        props.fatherDate.isSame(dayjs(slot?.date), 'month')
                      ) {
                        const arr = slot?.shift?.team?.map((t) => t?._id);
                        const arr2 = props.selectedKeys.map((s) => s.key);
                        if (
                          arr?.find((id) => arr2?.includes(id)) !== undefined
                        ) {
                          slot.users.forEach((slotUser) => {
                            if (
                              slotUser._id.toString() === user._id.toString()
                            ) {
                              isAssigned = true;
                            }
                          });
                        }
                      }
                    });
                    if (!isAssigned) {
                      onCallUsersNotAssigned.add(user._id.toString());
                    }
                  }
                }
              });
            }
          });
        });

        return {
          users: {
            onCallUsersAssigned: Array.from(onCallUsersAssigned),
            onCallUsersNotAssigned: Array.from(onCallUsersNotAssigned),
          },
          fatherDate: props.fatherDate,
          day: day,
          onCallUsersAssigned: onCallUsersAssigned.size,
          onCallUsersNotAssigned: onCallUsersNotAssigned.size,
        };
      });

      setLineData(lineData);
    }
  }, [
    JSON.stringify(appState.globalAllSlots),
    JSON.stringify(appState.allDepartments),
    JSON.stringify(appState.selectedUsers),
    props.fatherDate,
    props.selectedKeys,
  ]);

  return (
    <div
      className={style['wrap']}
      style={{
        borderTop: `3px solid ${topColors[Math.floor(Math.random() * 10)]}`,
      }}
    >
      <div className={style['head']}>
        <div style={{ fontWeight: 800 }}>מספר onCall משובצים</div>
        <div className={style['detailsClass']}>
          <ul
            style={{
              margin: 0,
              display: 'flex',
              marginRight: '-3.5vw',
            }}
          >
            <li
              className={style['liBulletClass']}
              style={{
                color: '#4fb6ae',
              }}
            >
              <div style={{ whiteSpace: 'nowrap' }}>שובץ למשמרת</div>
            </li>
            <li
              className={style['liBulletClass']}
              style={{
                color: 'red',
                marginRight: '3vw',
              }}
            >
              <div style={{ whiteSpace: 'nowrap' }}>לא שובץ למשמרת</div>
            </li>
          </ul>
        </div>
      </div>
      <div className={style['graph']}>
        <ResponsiveContainer width="100%" height="75%">
          <LineChart
            data={lineData}
            margin={{
              top: 10,
              right: 25,
              left: -25,
              bottom: -5,
            }}
          >
            <CartesianGrid
              horizontal
              vertical={false}
              strokeDasharray={' 0  '}
            />
            <XAxis
              interval={0}
              dataKey="day"
              tick={({ x, y, payload }) => {
                if (
                  Math.abs(
                    props.fatherDate.toDate().getTime() - new Date().getTime(),
                  ) <
                    1000 * 60 * 60 * 23.9 && //almost day
                  payload.value === new Date().getDate()
                )
                  return (
                    <g transform={`translate(${x},${y})`}>
                      <text
                        x={0}
                        y={0}
                        dy={16}
                        dx={11}
                        fontSize={18}
                        fontWeight="bold"
                      >
                        {payload.value}
                      </text>
                    </g>
                  );
                return (
                  <g transform={`translate(${x},${y})`}>
                    <text x={0} y={0} dy={16} textAnchor="end">
                      {payload.value}
                    </text>
                  </g>
                );
              }}
              domain={[1, props.fatherDate.daysInMonth()]}
            />
            <YAxis tickMargin={20} />
            <Tooltip
              content={(details) => {
                if (details && details.payload && details.payload.length > 0) {
                  const payload = details?.payload[0]?.payload;
                  const formattedDate = `${payload?.day}/${payload?.fatherDate?.month() + 1}/${payload?.fatherDate?.year()}`;
                  const assignedUsers = appState.selectedUsers.filter(
                    (user) =>
                      details &&
                      details.payload &&
                      details.payload.length > 0 &&
                      details.payload[0].payload?.users &&
                      details.payload[0].payload?.users?.onCallUsersAssigned &&
                      details.payload[0].payload?.users?.onCallUsersAssigned
                        .length > 0 &&
                      details.payload[0].payload?.users?.onCallUsersAssigned?.includes(
                        user._id,
                      ),
                  );
                  const notAssignedUsers = appState.selectedUsers.filter(
                    (user) =>
                      details &&
                      details.payload &&
                      details.payload.length > 0 &&
                      details.payload[0].payload?.users &&
                      details.payload[0].payload?.users
                        ?.onCallUsersNotAssigned &&
                      details.payload[0].payload?.users?.onCallUsersNotAssigned
                        .length > 0 &&
                      details.payload[0].payload?.users?.onCallUsersNotAssigned?.includes(
                        user._id,
                      ),
                  );

                  const assignedProfessions = assignedUsers.map((user) => {
                    return {
                      job: user.profession,
                      count: assignedUsers.filter(
                        (u) => u.profession === user.profession,
                      ).length,
                    };
                  });

                  const notAssignedProfessions = notAssignedUsers.map(
                    (user) => {
                      return {
                        job: user.profession,
                        count: notAssignedUsers.filter(
                          (u) => u.profession === user.profession,
                        ).length,
                      };
                    },
                  );

                  const totalDistinctJobs = new Set([
                    ...assignedProfessions.map((job) => job.job),
                    ...notAssignedProfessions.map((job) => job.job),
                  ]).size;

                  const data = [
                    ...assignedProfessions,
                    ...notAssignedProfessions,
                  ]
                    .filter((item, index, array) => {
                      return (
                        array.findIndex((t) => t.job === item.job) === index
                      );
                    })
                    .map((item) => {
                      const assignedCount = assignedProfessions.find(
                        (assignedItem) => assignedItem.job === item.job,
                      )?.count;
                      const notAssignedCount = notAssignedProfessions.find(
                        (notAssignedItem) => notAssignedItem.job === item.job,
                      )?.count;
                      return {
                        job: item.job,
                        assignedCount: assignedCount || 0,
                        notAssignedCount: notAssignedCount || 0,
                      };
                    });
                  return (
                    <div
                      style={{
                        width: `${totalDistinctJobs * 13}vw`,
                        backgroundColor:
                          totalDistinctJobs === 0 ? 'transparent' : '',
                      }}
                      className={style['tooltip-container']}
                    >
                      {totalDistinctJobs > 0 && (
                        <div
                          style={{
                            borderRadius: '5px',
                            fontSize: '14px',
                            fontWeight: '600',
                            color: '#333',
                            marginBottom: '.5vh',
                          }}
                        >
                          {formattedDate}
                        </div>
                      )}
                      <div className={style['bar-container']}>
                        <ResponsiveContainer
                          className={style['bar-container']}
                          width={'100%'}
                          height={'100%'}
                        >
                          <BarChart
                            width={900}
                            height={500}
                            data={data}
                            margin={{ top: 50, right: 30, left: 20, bottom: 5 }}
                          >
                            <CartesianGrid
                              horizontal
                              vertical={false}
                              strokeDasharray={'3 3'}
                            />
                            <XAxis dataKey={'job'} />
                            <YAxis
                              dataKey={'assignedCount'}
                              domain={[
                                0,
                                Math.max(
                                  ...data.map(
                                    (item) =>
                                      item.assignedCount +
                                      item.notAssignedCount,
                                  ),
                                ),
                              ]}
                              ticks={[
                                0,
                                Math.max(
                                  ...data.map(
                                    (item) =>
                                      item.assignedCount +
                                      item.notAssignedCount,
                                  ),
                                ) / 2,
                                Math.max(
                                  ...data.map(
                                    (item) =>
                                      item.assignedCount +
                                      item.notAssignedCount,
                                  ),
                                ),
                              ]}
                              tickMargin={20}
                            />
                            <Bar
                              style={{ borderRadius: '15px' }}
                              barSize={20}
                              dataKey={'assignedCount'}
                              stackId="a"
                              fill={'#4fb6ae'}
                            />
                            <Bar
                              style={{ borderRadius: '15px' }}
                              barSize={20}
                              dataKey={'notAssignedCount'}
                              stackId="a"
                              fill={'red'}
                            />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  );
                }
              }}
            />{' '}
            {Math.abs(
              props.fatherDate.toDate().getTime() - new Date().getTime(),
            ) <
              1000 * 60 * 60 * 23.9 && (
              <ReferenceLine
                x={new Date().getDate()}
                stroke="black"
              ></ReferenceLine>
            )}
            <Line
              type="monotone"
              dataKey="onCallUsersAssigned"
              stroke="#4fb6ae"
              activeDot={{ r: 8 }}
            />
            <Line
              type="monotone"
              dataKey="onCallUsersNotAssigned"
              stroke="red"
              activeDot={{ r: 8 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
});

export default RightBox;
