import React, { useState } from 'react';
import style from './SecondBox.module.css';
import LeftBox from './LeftBox/LeftBox';
import RightBox from './RightBox/RightBox';
import { Dayjs } from 'dayjs';
import { Department, Team } from '../../../utils/types';

export type AdminStatisticsBoxesProps = {
  fatherDate: Dayjs;
  selectedKeys: { key: string; obj: Team | Department }[];
};

const SecondBox = (props: AdminStatisticsBoxesProps) => {
  const [date, setDate] = useState<Dayjs>(props.fatherDate.startOf('month'));

  return (
    <div className={style['wrap']}>
      <LeftBox
        fatherDate={props.fatherDate}
        selectedKeys={props.selectedKeys}
        date={date}
        setDate={setDate}
      />
      <RightBox
        fatherDate={props.fatherDate}
        selectedKeys={props.selectedKeys}
        date={date}
        setDate={setDate}
      />
    </div>
  );
};

export default SecondBox;
