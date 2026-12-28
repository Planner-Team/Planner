import React, { FunctionComponent } from 'react';
import styles from './SegmentationLevels.module.css';

import { Card, Tooltip } from 'antd';
import { topColors } from '../../ThirdBox/RightBox/RightBox';
interface Data {
  level1: number | undefined;
  level2: number | undefined;
  level3: number | undefined;
  level4: number | undefined;
  notRecognized: number | undefined;
  all: number | undefined;
}
interface Props {
  title: string;
  data: Data;
}
const SegmentationLevels: FunctionComponent<Props> = ({ title, data }) => {
  const titles = [
    'רמה 1',
    'רמה 2',
    'רמה 3',
    'רמה 4',
    'לא מזוהה',
    'סה"כ',
    '',
  ];
  return (
    <Card
      className={styles['level-card']}
      bodyStyle={{ padding: 0 }}
      style={{
        borderTop: `3px solid ${topColors[Math.floor(Math.random() * 10)]}`,
      }}
    >
      <div className={styles['title']}>{title}</div>
      <div style={{ marginTop: '1vh' }}>
        {Object.keys(data).map((item, index) => (
          <div
            style={index === 3 ? { gap: '4.5vw' } : undefined}
            className={styles['line-level']}
          >
            <div>
              <Tooltip
                overlayInnerStyle={{ textAlign: 'center' }}
                placement="left"
                title={titles[index]}
              >
                <div className={styles[item]} />
              </Tooltip>
            </div>
            <div
              style={index === 3 ? { marginRight: '-1.6vw' } : undefined}
              className={styles['count-container']}
            >
              <div className={styles['count-image']}></div>
              <div className={styles['count']}>
                {data[item as keyof typeof data]}
              </div>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
};

export default SegmentationLevels;
