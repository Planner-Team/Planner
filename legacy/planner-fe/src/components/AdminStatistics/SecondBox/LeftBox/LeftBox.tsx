import React, { useEffect, useState } from 'react';
import style from './LeftBox.module.css';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { observer } from 'mobx-react';
import { useAppState } from '../../../../state/appState';
import dayjs, { Dayjs } from 'dayjs';
import { SecondBoxChildProps } from '../RightBox/RightBox';
import { topColors } from '../../ThirdBox/RightBox/RightBox';

interface LineDataItem {
  day: number;
  operational: number;
  notOperational: number;
}

const LeftBox = observer((props: SecondBoxChildProps) => {
  const appState = useAppState();

  const [lineData, setLineData] = useState<LineDataItem[]>([
    {
      day: 1,
      operational: 0,
      notOperational: 0,
    },
  ]);

  useEffect(() => {
    if (appState.globalAllSlots.length > 0) {
      const data = appState.globalAllSlots
        .map((slot) => {
          if (slot?.users?.length > 0) {
            if (dayjs(slot?.date).isSame(props.fatherDate, 'month')) {
              const arr = slot?.shift?.team?.map((t) => t?._id);
              const arr2 = props.selectedKeys.map((s) => s.key);
              if (arr?.find((id) => arr2?.includes(id)) !== undefined) {
                if (
                  slot?.shift?.type === 'absence' ||
                  slot?.shift?.type === 'chore'
                )
                  return null;
                else {
                  const date = dayjs(slot?.date);
                  return {
                    day: date.date(),
                    operational: slot?.shift?.isOperational ? 1 : 0,
                    notOperational: slot?.shift?.isOperational ? 0 : 1,
                  };
                }
              }
            }
          }
          return null;
        })
        .filter((item) => item !== null);

      const daysInMonth = props.fatherDate.daysInMonth();
      const result = Array.from({ length: daysInMonth }, (_, i) => {
        const day = i + 1;
        const found = data.filter((d) => d?.day === day);
        return {
          fatherDate: props.fatherDate,
          day: day,
          operational: found.reduce(
            (acc, curr) => acc + (curr?.operational || 0),
            0,
          ),
          notOperational: found.reduce(
            (acc, curr) => acc + (curr?.notOperational || 0),
            0,
          ),
        };
      });

      setLineData(result);
    }
  }, [
    JSON.stringify(appState.globalAllSlots),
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
        <div style={{ fontWeight: 800 }}>
          מספר עובדים במשמרת
        </div>
        <div className={style['detailsClass']}>
          <ul
            style={{
              margin: 0,
              display: 'flex',
              marginRight: '3vw',
            }}
            className={style['ul']}
          >
            <li
              className={style['liBulletClass']}
              style={{
                color: 'blue',
              }}
            >
              <div style={{ whiteSpace: 'nowrap' }}>שוטף</div>
            </li>
            <li
              className={style['liBulletClass']}
              style={{
                color: 'green',
                marginRight: '3vw',
              }}
            >
              <div style={{ whiteSpace: 'nowrap' }}>אופליין</div>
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
              strokeDasharray={'3 3'}
              horizontal
              vertical={false}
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
              content={(props) => {
                if (props && props.payload && props.payload.length > 0) {
                  const payload = props?.payload[0]?.payload;
                  const formattedDate = `${payload?.day}/${payload?.fatherDate?.month() + 1}/${payload?.fatherDate?.year()}`;
                  return (
                    <div
                      style={{
                        background: 'rgba(202, 202, 202, 0.3)',
                        padding: '10px',
                        borderRadius: '5px',
                        border: '1px solid #ccc',
                        fontSize: '14px',
                        fontWeight: '600',
                        color: '#333',
                      }}
                    >
                      {formattedDate}
                      <br />
                      שוטף: {payload.operational}
                      <br />
                      אופליין: {payload.notOperational}
                    </div>
                  );
                }
              }}
            />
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
              dataKey="operational"
              stroke="blue"
              activeDot={{ r: 8 }}
            />
            <Line
              type="monotone"
              dataKey="notOperational"
              stroke="green"
              activeDot={{ r: 8 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
});

export default LeftBox;
