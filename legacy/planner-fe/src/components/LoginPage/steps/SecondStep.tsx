import React, { useState } from 'react';
import style from '../loginPage.module.css';
import { Button, Form, Input, notification } from 'antd';
import { RequestRegister } from '../../../utils/types';
import { useAppState } from '../../../state/appState';

type Props = { setStep: (value: number) => void };

const SecondStep = (props: Props) => {
  const appState = useAppState();
  const [isErrorOf, setIsError] = useState<{
    fullname: boolean;
    username: boolean;
    teamName: boolean;
  }>({
    fullname: false,
    username: false,
    teamName: false,
  });
  const [form] = Form.useForm();
  const [request, setRequest] = useState<RequestRegister>({
    fullname: '',
    username: '',
    workId: '',
    role: '',
    teamName: '',
    cause: '',
    status: 'progress',
  });
  const HandleSubmit = async (values) => {
    if (values.fullname && values.username && values.teamName) {
      const result = await appState.createRequestForRegister(request);
      if ((await result) === 'success') {
        form.resetFields();
        props.setStep(3);
      } else {
        notification.error({ message: `${await result}` });
      }
    } else {
      setIsError({
        fullname: !values.fullname,
        username: !values.username,
        teamName: !values.teamName,
      });
    }
  };
  return (
    <Form
      form={form}
      onFinish={HandleSubmit}
      className={style['form']}
      dir="rtl"
      layout="vertical"
    >
      <Form.Item
        help={
          isErrorOf.fullname && (
            <div className={style['Form-Item']}>יש למלא את השדה הנ"ל</div>
          )
        }
        name="fullname"
        label="שם מלא"
        required
      >
        <Input
          onChange={({ target }) => {
            setRequest((prevRequest) => {
              return { ...prevRequest, fullname: target.value };
            });
          }}
          className={style['field']}
        />
      </Form.Item>
      <Form.Item
        help={
          isErrorOf.username && (
            <div className={style['Form-Item']}>יש למלא את השדה הנ"ל</div>
          )
        }
        name="username"
        label="שם משתמש"
        required
      >
        <Input
          onChange={({ target }) => {
            setRequest((prevRequest) => {
              return { ...prevRequest, username: target.value };
            });
          }}
          className={style['field']}
        />
      </Form.Item>{' '}
      <Form.Item
        help={
          isErrorOf.teamName && (
            <div className={style['Form-Item']}>יש למלא את השדה הנ"ל</div>
          )
        }
        name="teamName"
        label="שם צוות"
        required
      >
        <Input
          onChange={({ target }) => {
            setRequest((prevRequest) => {
              return { ...prevRequest, teamName: target.value };
            });
          }}
          className={style['field']}
        />
      </Form.Item>
      <Form.Item name="workId" label="מספר אישי">
        <Input
          onChange={({ target }) => {
            setRequest((prevRequest) => {
              return { ...prevRequest, workId: target.value };
            });
          }}
          className={style['field']}
        />
      </Form.Item>{' '}
      <Form.Item style={{ height: '6vh' }} name="role" label="תפקיד">
        <Input
          onChange={({ target }) => {
            setRequest((prevRequest) => {
              return { ...prevRequest, role: target.value };
            });
          }}
          className={style['field']}
        />
      </Form.Item>
      <Form.Item
        required
        style={{ height: '6vh', marginBottom: '11vh' }}
        name="cause"
        label="איך הגעת לעמוד?"
        help={
          isErrorOf.teamName && (
            <div className={style['Form-Item']} style={{ marginTop: '3vh' }}>
              יש למלא את השדה הנ"ל
            </div>
          )
        }
      >
        <Input.TextArea
          style={{
            resize: 'none',
            height: '11vh',

            overflowY: 'auto',
          }}
          onChange={({ target }) => {
            setRequest((prevRequest) => {
              return { ...prevRequest, cause: target.value };
            });
          }}
          className={style['cause_field']}
        />
      </Form.Item>
      <Form.Item>
        <Button className={style['submit_button']} htmlType="submit">
          להגשת בקשה
        </Button>
      </Form.Item>
    </Form>
  );
};

export default SecondStep;
