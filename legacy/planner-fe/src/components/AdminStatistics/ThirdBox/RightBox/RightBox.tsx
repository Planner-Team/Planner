import React, { useEffect, useState } from 'react';
import style from './RightBox.module.css';
import { Checkbox, DatePicker } from 'antd';
import {
  CalendarTwoTone,
  LeftOutlined,
  RightOutlined,
} from '@ant-design/icons';
import dayjs, { Dayjs } from 'dayjs';
import { Department, Team } from '../../../../utils/types';
import { observer } from 'mobx-react';
import { useAppState } from '../../../../state/appState';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export type ThirdBoxChildProps = {
  fatherDate: Dayjs;
  selectedKeys: { key: string; obj: Team | Department }[];
  date: Dayjs;
  setDate: React.Dispatch<React.SetStateAction<Dayjs>>;
  selectedSlots: ('operational' | 'not-operational')[];
  setSelectedSlots: React.Dispatch<
    React.SetStateAction<('operational' | 'not-operational')[]>
  >;
};

export const topColors: string[] = [
  'rgba(185, 145, 224, 1)',
  'rgba(245, 136, 88, 1)',
  'rgba(254, 181, 205, 1)',
  'rgba(121, 195, 227, 1)',
  'rgb(192, 151, 112)',
  'rgb(156, 167, 196)',
  'rgba(115, 168, 180, 1)',
  'rgba(255, 227, 168, 1)',
  'rgba(154, 161, 187, 1)',
  'rgba(240, 109, 77, 1)',
];

export const jobs: { job: string; color: string }[] = [
  { job: 'מקצוע 1', color: 'rgba(255, 235, 106, 1)' },
  { job: 'מקצוע 2', color: 'rgba(255, 162, 104, 1)' },
  { job: 'מקצוע 3', color: 'rgba(199, 229, 138, 1)' },
  { job: 'מקצוע 4', color: 'rgba(231, 215, 176, 1)' },
  { job: 'מקצוע 5', color: 'rgba(245, 136, 88, 1)' },
  { job: 'מקצוע 6', color: 'rgba(185, 145, 224, 1)' },
  { job: 'מקצוע 7', color: 'rgba(138, 217, 207, 1)' },
  { job: 'מקצוע 8', color: 'rgba(152, 255, 152, 1)' },
  { job: 'מקצוע 9', color: 'rgba(254, 181, 205, 1)' },
  { job: 'מקצוע 10', color: 'rgba(121, 195, 227, 1)' },
  { job: 'אחר', color: 'rgba(253, 214, 80, 1)' },
];

const dayInWeek = (c: string): number => {
  switch (c) {
    case 'א':
      return 0;

    case 'ב':
      return 1;

    case 'ג':
      return 2;

    case 'ד':
      return 3;

    case 'ה':
      return 4;

    case 'ו':
      return 5;

    case 'ש':
      return 6;

    default:
      return 0;
  }
};

const RightBox = observer((props: ThirdBoxChildProps) => {
  const appState = useAppState();

  const [chartData, setChartData] = useState(
    Array.from({ length: 7 }, () => ({})),
  );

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
      const data = appState.globalAllSlots
        .filter((slot) => slot?.shift?.type === 'shift')
        .filter((slot) => {
          if (props.selectedSlots.length === 1) {
            if (props.selectedSlots[0] === 'operational') {
              return slot?.shift?.isOperational;
            } else if (props.selectedSlots[0] === 'not-operational') {
              return !slot?.shift?.isOperational;
            }
          } else {
            return true;
          }
        })
        .map((slot) => {
          if (slot?.users?.length > 0) {
            if (props.date.isSame(dayjs(slot?.date), 'week')) {
              const arr = slot?.shift?.team?.map((t) => t?._id);
              const arr2 = props.selectedKeys.map((s) => s.key);
              if (arr?.find((id) => arr2?.includes(id)) !== undefined) {
                return {
                  day: dayjs(slot?.date).day(),
                  jobs: jobs.map((job) => {
                    return {
                      [job.job]: slot?.users?.filter(
                        (user) => user?.profession === job.job,
                      ).length,
                    };
                  }),
                };
              }
            }
          }
          return null;
        })
        .filter((item) => item !== null);

      const result = Array.from({ length: 7 }, (_, i) => {
        const day = i;
        const found = data.filter((d) => d !== null && d.day === day);
        const jobsData = found.reduce((acc, curr) => {
          if (curr !== null && curr.jobs !== null) {
            curr.jobs.forEach((job) => {
              if (job !== null) {
                Object.keys(job).forEach((key) => {
                  acc[key] = (acc[key] || 0) + job[key];
                });
              }
            });
          }
          return acc;
        }, {});

        return {
          name: dayjs().day(day).format('ddd'),
          ...jobsData,
        };
      }).reverse();

      setChartData(result);
    }
  }, [
    JSON.stringify(appState.globalAllSlots),
    props.date,
    props.selectedKeys,
    props.selectedSlots,
  ]);

  // useEffect(() => {
  //   document.addEventListener('click', handleOutsideClick);
  //   return () => {
  //     document.removeEventListener('click', handleOutsideClick);
  //   };
  // }, [openDatePicker]);

  const handleNextWeekClick = (): void => {
    const nextweek = props.date!.add(1, 'week');
    props.setDate(nextweek);
  };

  const handleBackWeekClick = (): void => {
    const nextweek = props.date!.subtract(1, 'week');
    props.setDate(nextweek);
  };

  const handleCheckBoxClick = (
    from: 'operational' | 'not-operational',
  ): void => {
    if (
      from === 'operational' &&
      props.selectedSlots?.includes('operational')
    ) {
      props.setSelectedSlots((prev) =>
        prev.filter((kind) => kind !== 'operational'),
      );
    } else if (
      from === 'operational' &&
      !props.selectedSlots?.includes('operational')
    ) {
      props.setSelectedSlots((prev) => [...prev, 'operational']);
    } else if (
      from === 'not-operational' &&
      props.selectedSlots?.includes('not-operational')
    ) {
      props.setSelectedSlots((prev) =>
        prev.filter((kind) => kind !== 'not-operational'),
      );
    } else if (
      from === 'not-operational' &&
      !props.selectedSlots?.includes('not-operational')
    ) {
      props.setSelectedSlots((prev) => [...prev, 'not-operational']);
    }
  };

  // const handleOutsideClick = (event: MouseEvent) => {
  //   if (
  //     event.target instanceof Element &&
  //     !event.target.closest('.ant-picker')
  //   ) {
  //     setOpenDatePicker(false);
  //   }
  // };

  return (
    <div
      className={style['wrap']}
      style={{
        borderTop: `3px solid ${topColors[Math.floor(Math.random() * 10)]}`,
      }}
    >
      <div className={style['head']}>
        <div className={style['headline']}>פילוח משמרות לפי מקצוע</div>
        <div className={style['DP-div']}>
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
            <div style={{ display: 'flex' }}>
              <RightOutlined onClick={handleNextWeekClick} />
              <div
                style={{ cursor: 'pointer', fontWeight: '600', height: '22px' }}
                onClick={(e) => {
                  e.stopPropagation();
                  setOpenDatePicker((prev) => !prev);
                }}
              >
                שבוע
              </div>
              <DatePicker
                key={props.fatherDate.valueOf()}
                picker="week"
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
                onChange={(date: dayjs.Dayjs) => {
                  if (date !== null) {
                    props.setDate(date);
                  }
                }}
                disabledDate={(d: Dayjs) =>
                  d?.isAfter(props.fatherDate?.endOf('month')) ||
                  d?.isBefore(props.fatherDate?.startOf('month'))
                }
                open={openDatePicker ? openDatePicker : undefined}
                onClick={(e) => {
                  e.stopPropagation();
                  setOpenDatePicker((prev) => !prev);
                }}
                onOpenChange={(s) => setOpenDatePicker(s)}
                popupClassName={style['popupClassName']}
              />
              <LeftOutlined onClick={handleBackWeekClick} />
            </div>
          </div>
        </div>
      </div>
      <div className={style['checkboxes']}>
        <div className={style['check']}>
          <h5 style={{ margin: 0 }}>משמרות פעילות</h5>
          <Checkbox
            checked={props.selectedSlots.includes('operational')}
            onClick={() => handleCheckBoxClick('operational')}
            style={{ zoom: 1.5, fontSize: '10px' }}
          />
        </div>
        <div className={style['check']}>
          <h5 style={{ margin: 0 }}>משמרות רגילות</h5>
          <Checkbox
            checked={props.selectedSlots.includes('not-operational')}
            onClick={() => handleCheckBoxClick('not-operational')}
            style={{ zoom: 1.5, fontSize: '10px' }}
          />
        </div>
      </div>
      <div className={style['graph']}>
        <ResponsiveContainer width={'100%'} height={'99%'}>
          <BarChart
            data={chartData}
            margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray={'3 3'} />
            <XAxis
              dataKey={'name'}
              tickFormatter={(tick) => {
                const char = tick?.charAt(0);
                const date = props.date
                  .startOf('week')
                  .add(dayInWeek(char), 'day');
                return `${date.format('ddd')} ${date.date()}/${date.month() + 1}`;
              }}
            />
            <YAxis tickMargin={20}/>
            <Tooltip
              content={(tooltipProps) => {
                if (
                  tooltipProps &&
                  tooltipProps.payload &&
                  tooltipProps.payload.length > 0
                ) {
                  const jobsWithValues = tooltipProps.payload
                    .map((payload) => ({
                      job: payload.dataKey,
                      value: payload.value,
                    }))
                    .filter((j) => {
                      if (typeof j.value === 'number') {
                        return j.value > 0;
                      }
                    });

                  const sortedJobs = jobsWithValues.sort((a, b) => {
                    if (a.value === undefined || b.value === undefined) {
                      return 0;
                    }
                    return (b.value as number) - (a.value as number);
                  });

                  const jobsList = sortedJobs.map(
                    (job) =>
                      tooltipProps &&
                      tooltipProps.payload &&
                      tooltipProps.payload.length > 0 && (
                        <span key={job.job} style={{ marginRight: '10px' }}>
                          <span
                            style={{
                              width: '10px',
                              height: '10px',
                              borderRadius: '50%',
                              backgroundColor: jobs.find(
                                (j) => j.job === job.job,
                              )?.color,
                              display: 'inline-block',
                              marginLeft: '5px',
                            }}
                          />
                          {job.job}: {job.value}
                        </span>
                      ),
                  );
                  const char = tooltipProps.label?.charAt(0);
                  const formattedDate = `${tooltipProps.label} ${props.date
                    .startOf('week')
                    .add(dayInWeek(char), 'day')
                    .date()}/${
                    props.date
                      .startOf('week')
                      .add(dayInWeek(char), 'day')
                      .month() + 1
                  }/${props.date
                    .startOf('week')
                    .add(dayInWeek(char), 'day')
                    .year()}`;
                  return (
                    <div
                      style={{
                        background: 'rgb(255, 255, 255)',
                        padding: '10px',
                        borderRadius: '5px',
                        border: '1px solid #ccc',
                        fontSize: '14px',
                        fontWeight: '600',
                        color: '#333',
                        display: 'flex',
                        flexDirection: 'column',
                        width: '200px',
                        height: `${23 * jobsList.length + 30}px`,
                        position: 'relative',
                        right: 0,
                        top: `-${25 * jobsList.length}px`,
                      }}
                    >
                      {formattedDate}
                      {jobsList}
                    </div>
                  );
                }
              }}
            />
            {jobs.map((job) => (
              <Bar
                key={job.job}
                dataKey={job.job}
                stackId={'a'}
                fill={jobs.find((j) => j.job === job.job)?.color}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
});

export default RightBox;
