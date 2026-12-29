import React, { useEffect, useState } from 'react';
import style from './loginPage.module.css';
import { useAppState } from '../../state/appState';
import welcomeSvg from '../../media/LoginPageMedia/Welcome to.svg';
import logo from '../../media/LoginPageMedia/logo.svg';
import help from '../../media/LoginPageMedia/help.svg';
import FirstStep from './steps/FirstStep';
import SecondStep from './steps/SecondStep';
import ThirdStep from './steps/ThirdStep';
import ContactUs from '../ContactUs';
import { useParams } from 'react-router-dom';
import StatusRequestsPage from './StatusRequestsPage';
import { observer } from 'mobx-react';



const LoginPage = observer(() => {
  const [step, setStep] = useState<number>(1);
  const [isOpenContact, setIsOpenContact] = useState<boolean>(false);

  const appState = useAppState();

  const { username } = useParams();

  useEffect(() => {
    if (username) {
      appState.getMyRequestForRegister(username);
    }
  }, []);

  useEffect(() => {
    if (appState.myRequestRegister) setStep(4);
  }, [appState.myRequestRegister]);

  return (
    <div className={style['general_container']}>
      <div className={style['background']}>
        <div className={style['background_container']}>
          <img src={welcomeSvg} width="80%"></img>
          <img src={logo}></img>
        </div>
      </div>
      <div className={style['login_background']}>
        <div className={style['login_container']}>
          <text className={style['text']}>מערכת Planner</text>
          <text className={style['text']}>הפלטפורמה לניהול הצוות</text>
          {step === 1 && <FirstStep setStep={setStep} />}
          {step === 2 && <SecondStep setStep={setStep} />}
          {step === 3 && <ThirdStep setStep={setStep} />}
          {step === 4 && (
            <StatusRequestsPage request={appState.myRequestRegister} />
          )}
          <footer className={style['footer']}>
            <div
              onClick={() => {
                setIsOpenContact(true);
              }}
              className={style['contact_us_container']}
            >
              <img src={help} />
              <span>לפניה לצוות פיתוח</span>
            </div>
          </footer>
          <ContactUs
            isOpen={isOpenContact}
            handleClose={() => {
              setIsOpenContact(false);
            }}
          ></ContactUs>
        </div>
      </div>
    </div>
  );
});

export default LoginPage;
