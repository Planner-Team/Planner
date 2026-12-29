import React, { useEffect, useState } from 'react';
import classes from './FirstTab.module.css';
import { observer } from 'mobx-react';
import { useAppState } from '../../../state/appState';
import { Carousel, Empty, Tooltip } from 'antd';
import {getTextColor} from '../../../utils/getTextColor';
import { PopulateSlot } from '../../../utils/types';

export const manageLongName = (str: string): any => {
  if (str?.length <= 20) {
    return str;
  } else {
    return (
      <Tooltip color="gray" placement="top" title={str}>
        {'...' + str?.substring(0, 20)}
      </Tooltip>
    );
  }
};

const FirstTab = observer(() => {
  const appState = useAppState();
  appState.selectedShiftTypes = [];
  const [chores, setChores] = useState<PopulateSlot[]>([]);
  const [absence, setAbsence] = useState<PopulateSlot[]>([]);

  const [mode, setMode] = useState<number>(0);

  useEffect(() => {
    setChores(() =>
      appState.globalAllSlots?.filter(
        (slot) =>
          slot?.shift?.type === 'chore' &&
          appState.selectedTeams.includes(slot.shift?.team[0]?.name) &&
          Math.abs(
            (new Date(appState.selectedDate).getTime() -
              new Date(slot.date).getTime()) /
              (1000 * 60 * 60),
          ) < 24,
      ),
    );

    setAbsence(() =>
      appState.globalAllSlots?.filter(
        (slot) =>
          slot?.shift?.type === 'absence' &&
          appState.selectedTeams.includes(slot.shift?.team[0]?.name) &&
          Math.abs(
            (new Date(appState.selectedDate).getTime() -
              new Date(slot.date).getTime()) /
              (1000 * 60 * 60),
          ) < 24,
      ),
    );
  }, [appState.globalAllSlots, appState.selectedTeams]);

  return (
    <div className={classes['wrap']}>
      <Carousel
        dotPosition="left"
        dots={{ className: classes['dots'] }}
        afterChange={(current) => {
          setMode(current);
        }}
      >
        <div className={classes['head']}>
          <h4>{'בשיבוץ חופשה'}</h4>
        </div>
        <div className={classes['head']}>
          <h4>{'בשיבוץ מטלות'}</h4>
        </div>
      </Carousel>
      <div className={classes['body']}>
        {mode === 0 ? (
          absence?.map((slot) =>
            slot.users?.map((user) => (
              <div className={classes['card']}>
                <div
                  style={{
                    backgroundColor: slot.shift?.color,
                    color: getTextColor(slot.shift?.color),
                  }}
                  className={classes['color']}
                ></div>
                <div className={classes['text']}>
                  <div className={classes['header']}>
                    {slot.shift?.team[0]?.name}
                  </div>
                  <div className={classes['data']}>
                    <div className={classes['name']}>
                      {manageLongName(user?.name)} -
                    </div>
                    <div className={classes['title']}>
                      {manageLongName(slot.shift?.title)}
                    </div>
                  </div>
                </div>
              </div>
            )),
          )
        ) : mode === 1 ? (
          chores?.map((slot) =>
            slot.users?.map((user) => (
              <div className={classes['card']}>
                <div
                  style={{
                    backgroundColor: slot.shift?.color,
                    color: getTextColor(slot.shift?.color),
                  }}
                  className={classes['color']}
                ></div>
                <div className={classes['text']}>
                  <div className={classes['header']}>
                    {slot.shift?.team[0]?.name}
                  </div>
                  <div className={classes['data']}>
                    <div className={classes['name']}>
                      {manageLongName(user?.name)} -
                    </div>
                    <div className={classes['title']}>
                      {manageLongName(slot.shift?.title)}
                    </div>
                  </div>
                </div>
              </div>
            )),
          )
        ) : (
          <div style={{ marginTop: '1vh' }}>
            <Empty />
          </div>
        )}
      </div>
    </div>
  );
});

export default FirstTab;
