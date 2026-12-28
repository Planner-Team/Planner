import React, { useEffect, useState } from 'react';
import style from './RightBox.module.css';
import { DatePicker, Empty } from 'antd';
import {
  CalendarTwoTone,
  LeftOutlined,
  RightOutlined,
} from '@ant-design/icons';
import dayjs, { Dayjs } from 'dayjs';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { observer } from 'mobx-react';
import { useAppState } from '../../../../state/appState';
import { Department, Team } from '../../../../utils/types';
import { topColors } from '../../ThirdBox/RightBox/RightBox';

export type SecondBoxChildProps = {
  fatherDate: Dayjs;
  selectedKeys: { key: string; obj: Team | Department }[];
  date: Dayjs;
  setDate: React.Dispatch<React.SetStateAction<Dayjs>>;
};

const colors: string[] = [
  '#FFD56D',
  '#1CCAB8',
  '#8280FF',
  '#064890',
  '#b93a70',
];

const names = ['', '', 'חופשה', 'מטלות'];

const RightBox = observer((props: SecondBoxChildProps) => {
  const appState = useAppState();

  const [pieData, setPieData] = useState<
    {
      name: string;
      value: number;
    }[]
  >([
    { name: '', value: 0 },
    { name: ' ', value: 0 },
    { name: 'חופשה', value: 0 },
    { name: 'מטלות', value: 0 },
  ]);

  const [openDatePicker, setOpenDatePicker] = useState<boolean>(false);

  useEffect(() => {
    if (dayjs(new Date()).isSame(props.fatherDate, 'month')) {
      props.setDate(dayjs(new Date()));
    } else {
      props.setDate(props.fatherDate.startOf('month'));
    }
  }, [props.fatherDate]);

  useEffect(() => {
    if (appState.globalAllSlots.length > 0) {
      const data = appState.globalAllSlots.map((slot) => {
        if (slot?.users?.length > 0) {
          if (props.date.isSame(dayjs(slot?.date), 'day')) {
            const arr = slot?.shift?.team?.map((t) => t?._id);
            const arr2 = props.selectedKeys.map((s) => s.key);
            if (arr?.find((id) => arr2?.includes(id)) !== undefined) {
              if (slot?.shift?.type === 'absence') return 'חופשה';
              else if (slot?.shift?.type === 'chore') return 'מטלות';
              else if (slot?.shift?.isOperational) return 'שוטף';
              else if (!slot?.shift?.isOperational) return 'אופליין';
            }
          }
        }
      });

      const counts = {};

      data.forEach((item) => {
        if (item) {
          counts[item] = (counts[item] || 0) + 1;
        }
      });

      const result = names.map((name) => ({ name, value: counts[name] || 0 }));

      setPieData(result);
    }
  }, [JSON.stringify(appState.globalAllSlots), props.date, props.selectedKeys]);

  const handleNextDayClick = (): void => {
    const nextday = props.date!.add(1, 'day');
    props.setDate(nextday);
  };
  const handleBackDayClick = (): void => {
    const nextday = props.date!.subtract(1, 'day');
    props.setDate(nextday);
  };
  return (
    <div
      className={style['wrap']}
      style={{
        borderTop: `3px solid ${topColors[Math.floor(Math.random() * 10)]}`,
      }}
    >
      <div className={style['DP-div']}>
        <p style={{ fontWeight: '800' }}>עכ נוכחות יומי</p>
        <div className={style['datePickerClass']}>
          <div style={{ height: '18px' }}>
            <CalendarTwoTone
              style={{ cursor: 'pointer', fontSize: '1.1rem' }}
              onClick={(e) => {
                e.stopPropagation();
                setOpenDatePicker((prev) => !prev);
              }}
            />
          </div>
          <div>
            <RightOutlined onClick={handleNextDayClick} />
            <DatePicker
              key={props.fatherDate.valueOf()}
              picker="date"
              value={props.date}
              variant="borderless"
              suffixIcon={null}
              allowClear={false}
              inputReadOnly
              className={style['date_picker']}
              style={{
                padding: 0,
                width: '4vw',
                marginRight: '0.225vw',
                marginLeft: '0.1vw',
              }}
              size="middle"
              format={'DD/MM/YYYY'}
              open={openDatePicker ? openDatePicker : undefined}
              onChange={(date: dayjs.Dayjs) => {
                if (date !== null) {
                  props.setDate(date);
                }
              }}
              disabledDate={(d: Dayjs) =>
                d?.isAfter(props.fatherDate?.endOf('month')) ||
                d?.isBefore(props.fatherDate?.startOf('month'))
              }
              onClick={(e) => {
                e.stopPropagation();
                setOpenDatePicker((prev) => !prev);
              }}
              onOpenChange={(s) => setOpenDatePicker(s)}
            />
            <LeftOutlined onClick={handleBackDayClick} />
          </div>
        </div>
      </div>
      <div className={style['cake-wrap']}>
        <div className={style['detailsClass']}>
          <ul style={{ margin: 0, marginTop: '1vh' }}>
            {pieData.map((entry, index) => (
              <li
                className={style['liBulletClass']}
                key={index}
                style={{ color: colors[index % colors.length] }}
              >
                <div style={{ whiteSpace: 'nowrap' }}>
                  {entry.value} - {entry.name}
                </div>
              </li>
            ))}
          </ul>
        </div>
        <div className={style['cake']}>
          {pieData.length === 0 ||
          pieData.every((entry) => entry.value === 0) ? (
            <Empty style={{ marginTop: '2vh', marginRight: '7vw' }} />
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart width={250} height={250} key={JSON.stringify(pieData)}>
                <Pie
                  style={{ outline: 'none' }}
                  dataKey={'value'}
                  isAnimationActive={true}
                  data={pieData}
                  cx={'30%'}
                  cy={'45%'}
                  innerRadius={'50%'}
                  outerRadius={'90%'}
                  fill={'#8884d8'}
                >
                  {pieData?.map((_, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={colors[index % colors.length]}
                    />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
});

export default RightBox;
