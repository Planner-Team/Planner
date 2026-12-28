import { observer } from 'mobx-react';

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
import { useAppState } from '../../../state/appState';
import { jobs } from '../ThirdBox/RightBox/RightBox';
import { User } from '../../../utils/types';
import styles from './demographicLine.module.css';
import { Dayjs } from 'dayjs';

type Props = {
  data: { date: string | undefined; sumPeople: number; users: User[] }[];
  fatherDate: Dayjs;
};

const EndDateGraph = observer((props: Props) => {
  return (
    <ResponsiveContainer width="100%" height="70%">
      <LineChart
        data={props.data}
        margin={{
          top: 10,
          right: 25,
          left: -25,
          bottom: 5,
        }}
      >
        <CartesianGrid strokeDasharray={'3 3'} horizontal vertical={false} />
        <XAxis
          interval={0}
          dataKey="date"
          tick={({ x, y, payload }) => {
            if (
              Math.abs(
                props.fatherDate.toDate().getTime() - new Date().getTime(),
              ) <
                1000 * 60 * 60 * 23.9 &&
              parseInt(payload.value) === new Date().getDate()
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
        />
        <YAxis tickMargin={27} />
        <Tooltip
          content={(details) => {
            if (details.payload && details.payload[0]) {
              const data = details.payload[0].payload.users
                .map((item) => {
                  if (details.payload)
                    return {
                      job: item.profession,
                      count: details.payload[0].payload.users.filter(
                        (user) => user.profession === item.profession,
                      ).length,
                    };
                })
                .filter((item, index, array) => {
                  return (
                    array.map((item) => item.job).indexOf(item.job) === index
                  );
                });
              if (details && details.payload && details.payload.length > 0) {
                return (
                  <div
                    style={{
                      width: `${props.data.filter((item) => details.payload && details.payload[0] && item.date === details.payload[0].payload.date).reduce((acc, item) => acc + item.users.length, 0) * 11}vw`,
                    }}
                    className={styles['tooltip-container']}
                  >
                    <div className={styles['bar-container']}>
                      <ResponsiveContainer
                        className={styles['bar-container']}
                        width={'100%'}
                        height={'100%'}
                      >
                        <BarChart
                          width={900}
                          height={500}
                          data={data}
                          margin={{ top: 50, right: 30, left: 20, bottom: 5 }}
                        >
                          <CartesianGrid strokeDasharray={'3 3'} />
                          <XAxis dataKey={'job'} />
                          <YAxis dataKey={'count'} tickMargin={20} />
                          <Bar
                            style={{ borderRadius: '15px' }}
                            barSize={20}
                            dataKey={'count'}
                            fill={jobs[9].color}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                );
              }
            }
          }}
        />{' '}
        {Math.abs(props.fatherDate.toDate().getTime() - new Date().getTime()) <
          1000 * 60 * 60 * 23.9 && (
          <ReferenceLine x={new Date().getDate().toString()} stroke="black" />
        )}
        <Line
          type="monotone"
          dataKey="sumPeople"
          stroke="blue"
          activeDot={{ r: 8 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
});

export default EndDateGraph;
