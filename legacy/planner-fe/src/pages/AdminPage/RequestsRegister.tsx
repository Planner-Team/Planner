import React, { useEffect, useState } from 'react';
import { useAppState } from '../../state/appState';
import RequestCard from './RequestCard';
import { RequestRegister } from '../../utils/types';
import style from './adminPage.module.css';
import { Empty } from 'antd';

const RequestsRegister = () => {
  const appState = useAppState();
  const [allRequests, setAllRequests] = useState<RequestRegister[] | null>(
    null,
  );
  async function renderRequests() {
    await appState.getAllRequestsForRegister();
    setAllRequests(appState.allRequestForRegister);
  }
  useEffect(() => {
    renderRequests();
  }, []);
  return (
    <div className={style['requestRegister_container']}>
      <div
        className={
          style[
            allRequests && allRequests?.length > 0
              ? 'requests_list'
              : 'empty_container'
          ]
        }
      >
        {allRequests && allRequests?.length > 0 ? (
          appState.allRequestForRegister?.map((RequestRegister) => (
            <RequestCard
              renderRequest={renderRequests}
              editable
              request={RequestRegister}
            />
          ))
        ) : (
          <p style={{ fontSize: '2rem' }}>אין בקשות של משתמשים להרשמה</p>
        )}
      </div>
    </div>
  );
};

export default RequestsRegister;
