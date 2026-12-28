import React from 'react';
import { DragOutlined } from '@ant-design/icons';
import styles from './DragHandle.module.css';
import { Tooltip } from 'antd';

interface DragHandleProps {
  orderNumber: string | number;
}

export const DragHandle: React.FC<DragHandleProps> = ({orderNumber}) => {
  return (
    <Tooltip title="גרור לסדר">
      <div className={styles.dragHandle}>
        <span className={styles.dragNumber}>{orderNumber}</span>
        <DragOutlined className={styles.dragIcon} />
      </div>
    </Tooltip>
  );
};