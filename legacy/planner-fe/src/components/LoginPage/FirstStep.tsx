import style from '../loginPage.module.css';
import picture from '../../../media/LoginPageMedia/pic.svg';
import { Button } from 'antd';
type Props = { setStep: (value: number) => void };

const FirstStep = (props: Props) => {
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
        <text className={style['subTitle']}>הכלקראניהומפל</text>
        <text className={style['subTitle']}>המשמרות + מטלות + זמני בית</text>
        <text className={style['subTitle']}>תחת קורת גג אחת</text>
        <img style={{ marginTop: '4vh' }} height={'350vh'} src={picture} />
      </div>
      <Button
        onClick={() => {
          props.setStep(2);
        }}
        className={style['request_button']}
      >
        הגשת בקשה לפתיחת צוות
      </Button>
    </div>
  );
};

export default FirstStep;
