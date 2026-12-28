import { Button } from 'antd';
import React from 'react';
import picture from '../../../media/LoginPageMedia/pic.svg';
import style from '../loginPage.module.css';
import { navigateTo } from '../../../utils/navigate';
type Props = { setStep: (value: number) => void };

const ThirdStep = (props: Props) => {
  return (
    <div
      style={{
        lineHeight: '10vh',
        display: 'flex',
        flexDirection: 'column',
        gap: '6vh',
        alignItems: 'center',
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <text className={style['subTitle']}>הכלי למפקראקל</text>
        <text className={style['subTitle']}>המשמרות + מטלות + זמני בית</text>
        <text className={style['subTitle']}>תחת קורת גג אחת</text>
        <img style={{ marginTop: '4vh' }} height={'350vh'} src={picture} />
      </div>
      <Button
        onClick={() => {
          props.setStep(4);
        }}
        className={style['success']}
      >
        הבקשה נשלחה בהצלחה
      </Button>
    </div>
  );
};

export default ThirdStep;
