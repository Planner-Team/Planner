import React from 'react';
import styles from './genderGraph.module.css';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Label,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAppState } from '../../../../state/appState';
import { observer } from 'mobx-react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faMars } from '@fortawesome/free-solid-svg-icons';
import { faVenus } from '@fortawesome/free-solid-svg-icons';
import { User } from '../../../../utils/types';
import { topColors } from '../../ThirdBox/RightBox/RightBox';
type Props = { users: User[] };

const GenderGraph = observer((props: Props) => {
  const data = [
    {
      female: props.users.filter((user) => user.gender === 'female').length,
    },
    {
      male: props.users.filter((user) => user.gender === 'male').length,
    },
  ];
  return (
    <div
      className={styles['container']}
      style={{
        borderTop: `3px solid ${topColors[Math.floor(Math.random() * 10)]}`,
      }}
    >
      {' '}
      <div className={styles['title']}>מין</div>
      <ResponsiveContainer
        className={styles['bar-container']}
        width={'100%'}
        height={'90%'}
      >
        <BarChart
          width={900}
          height={500}
          data={data}
          margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
        >
          <Tooltip
            content={(props) => {
              if (props.payload && props.payload.length > 0) {
                return (
                  <div className={styles['tooltip']}>
                    {props.payload[0].payload?.male && (
                      <div style={{ color: '#a1a1ff' }}>
                        מספר העובדים: {props.payload[0].payload?.male}
                      </div>
                    )}
                    {props.payload[0].payload?.female && (
                      <div style={{ color: '#ff647f' }}>
                        מספר העובדות: {props.payload[0].payload?.female}
                      </div>
                    )}
                  </div>
                );
              }
            }}
          />
          <CartesianGrid strokeDasharray={'3 3'} />
          <XAxis
            tickFormatter={(tick, index) => {
              if (index === 0) {
                return 'עובדות';
              }
              return 'עובדים';
            }}
          />

          <YAxis tickMargin={27}/>
          {data.map((item, index) => {
            return (
              <Bar
                style={{ borderRadius: '15px' }}
                barSize={40}
                key={index === 0 ? item.male : item.female}
                dataKey={index === 0 ? 'male' : 'female'}
                stackId={'a'}
                fill={index === 0 ? '#a1a1ff' : 'pink'}
                shape={(props) => (
                  <g>
                    <rect
                      x={props.x}
                      y={props.y}
                      width={props.width}
                      height={props.height}
                      fill={props.fill}
                    />
                    <foreignObject
                      x={props.x + props.width / 2 - 10}
                      y={175}
                      width={20}
                      height={20}
                    >
                      {(props.payload?.male || props.payload?.female) && (
                        <FontAwesomeIcon
                          icon={props.payload?.male ? faMars : faVenus}
                          style={{ fontSize: 16}}
                        />
                      )}
                    </foreignObject>
                  </g>
                )}
              >
                {' '}
              </Bar>
            );
          })}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
});

export default GenderGraph;
