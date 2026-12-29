import React, { useState } from 'react';
import style from './ThirdBox.module.css';
import LeftBox from './LeftBox/LeftBox';
import RightBox from './RightBox/RightBox';
import { AdminStatisticsBoxesProps } from '../SecondBox/SecondBox';
import { Dayjs } from 'dayjs';

const ThirdBox = (props: AdminStatisticsBoxesProps) => {
  const [date, setDate] = useState<Dayjs>(props.fatherDate.startOf('month'));
  const [selectedSlots, setSelectedSlots] = useState<
    ('operational' | 'not-operational')[]
  >(['operational', 'not-operational']);
  return (
    <div className={style['wrap']}>
      <LeftBox
        date={date}
        setDate={setDate}
        fatherDate={props.fatherDate}
        selectedKeys={props.selectedKeys}
        selectedSlots={selectedSlots}
        setSelectedSlots={setSelectedSlots}
      />
      <RightBox
        date={date}
        setDate={setDate}
        fatherDate={props.fatherDate}
        selectedKeys={props.selectedKeys}
        selectedSlots={selectedSlots}
        setSelectedSlots={setSelectedSlots}
      />
    </div>
  );
};

export default ThirdBox;
