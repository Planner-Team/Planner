import React from 'react';
import styles from './demographicLine.module.css';
import { observer } from 'mobx-react';
import { useAppState } from '../../../state/appState';
import { Department, Team, User } from '../../../utils/types';
import EndDateGraph from './EndDateGraph';
import dayjs, { Dayjs } from 'dayjs';
import SegmentationLevels from './SegmentationLevels/SegmentationLevels';
import GenderGraph from './genderGraph/GenderGraph';
import { topColors } from '../ThirdBox/RightBox/RightBox';
type Props = {
  selectedUsers: User[];
  date: Dayjs;
  selectedKeys: { key: string; obj: Team | Department }[];
};

const DemographicLine = observer((props: Props) => {
  const level3Values = ['רמה 3', 'רמה 4', 'רמה 5', 'רמה 6', 'רמה 7'];
  const level4Values = [
    'רמה 8',
    'רמה 9',
    'רמה 10',
    'רמה 11',
    'רמה 12',
    'רמה 13',
    'רמה 14',
    'רמה 15',
  ];

  const level1Length = props.selectedUsers.filter(
    (user) => user.level === 'רמה 1',
  ).length;
  const level2Length = props.selectedUsers.filter(
    (user) => user.level === 'רמה 2',
  ).length;
  const level3Length = props.selectedUsers.filter((user) =>
    level3Values.includes(user.level || ''),
  ).length;
  const level4Length = props.selectedUsers.filter((user) =>
    level4Values.includes(user.level || ''),
  ).length;
  const notRecognizedLength = props.selectedUsers.filter(
    (user) =>
      !level4Values.includes(user.level || '') &&
      !level3Values.includes(user.level || '') &&
      user.level !== 'רמה 1' &&
      user.level !== 'רמה 2',
  ).length;

  return (
    <div className={styles['container']}>
      <GenderGraph users={props.selectedUsers} />
      <SegmentationLevels
        title="פילוח רמות"
        data={{
          level1: level1Length,
          level2: level2Length,
          level3: level3Length,
          level4: level4Length,
          notRecognized: notRecognizedLength,
          all:
            level1Length +
            level2Length +
            level3Length +
            level4Length +
            notRecognizedLength,
        }}
      />
      <div
        className={styles['graphs-container']}
        style={{
          borderTop: `3px solid ${topColors[Math.floor(Math.random() * 10)]}`,
        }}
      >
        <div className={styles['graph-title']}>גרף סיום</div>{' '}
        <EndDateGraph
          fatherDate={props.date}
          data={new Array(props.date.endOf('month').get('date'))
            .fill('')
            .flatMap((_, index) => {
              return {
                date: dayjs(props.date)
                  .set('date', index + 1)
                  .date()
                  .toString(),
                sumPeople: props.selectedUsers.filter((user) => {
                  if (user.endDate)
                    return (
                      dayjs(user.endDate)
                        .startOf('day')
                        .toDate()
                        .getTime() ===
                      dayjs(props.date)
                        .set('date', index + 1)
                        .startOf('day')
                        .toDate()
                        .getTime()
                    );
                }).length,
                users: props.selectedUsers.filter((user) => {
                  if (user.endDate)
                    return (
                      dayjs(user.endDate)
                        .startOf('day')
                        .toDate()
                        .getTime() ===
                      dayjs(props.date)
                        .set('date', index + 1)
                        .startOf('day')
                        .toDate()
                        .getTime()
                    );
                }),
              };
            })
            .filter((item) => item.date)}
        ></EndDateGraph>
      </div>{' '}
    </div>
  );
});

export default DemographicLine;
