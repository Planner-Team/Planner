import React, { useEffect } from 'react';
import { RequestRegister } from '../../utils/types';
import style from '../../components/LoginPage/loginPage.module.css';
import { Button, Card, Tooltip } from 'antd';
import { useAppState } from '../../state/appState';
import {
  CheckCircleOutlined,
  CloseCircleOutlined,
  UndoOutlined,
} from '@ant-design/icons';
import { request } from 'http';
type Props = {
  request: RequestRegister;
  renderRequest?: () => void;
  editable: boolean;
};

const RequestCard = ({ request, editable, renderRequest }: Props) => {
  const appState = useAppState();
  const updateStatus = async (status: 'canceld' | 'progress' | 'confirm') => {
    appState.updateRequestRegister({
      ...request,
      status: status,
    });
  };

  return (
    <Card
      className={style['request_card']}
      title={
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div className={style[request.status]} />
          {appState.userInfo?.role === 'admin' && (
            <div style={{ display: 'flex', gap: '1vw' }}>
              {' '}
              {request.status !== 'canceld' && (
                <Tooltip title="ביטול">
                  {' '}
                  <CloseCircleOutlined
                    onClick={() => {
                      updateStatus('canceld');
                      if (renderRequest) renderRequest();
                    }}
                  />
                </Tooltip>
              )}
              {request.status !== 'confirm' && (
                <Tooltip title="אישור">
                  <CheckCircleOutlined
                    onClick={() => {
                      updateStatus('confirm');
                      if (renderRequest) renderRequest();
                    }}
                  />
                </Tooltip>
              )}
              {(request.status === 'confirm' ||
                request.status === 'canceld') && (
                <Tooltip title="בתהליך">
                  <UndoOutlined
                    onClick={() => {
                      updateStatus('progress');
                      if (renderRequest) renderRequest();
                    }}
                  />
                </Tooltip>
              )}
            </div>
          )}{' '}
        </div>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <span className={style['field']}> שם מלא:{request.fullname}</span>
        <span className={style['field']}>שם משתמש: {request.username}</span>
        <span className={style['field']}>
          {' '}
          מספר:{request.workId}
        </span>
        <span className={style['field']}> תפקיד:{request.role}</span>
        <span className={style['field']}>שם צוות: {request.teamName}</span>
      </div>
    </Card>
  );
};

export default RequestCard;
