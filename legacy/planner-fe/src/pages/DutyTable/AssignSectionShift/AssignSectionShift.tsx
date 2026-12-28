import { Button, Form, Input, Radio, Select } from 'antd';
import { useAppState } from '../../../state/appState';
import styles from './AssignSectionShift.module.css';
import './index.css';
import { observer } from 'mobx-react';
import { Department, PopulateSlot, Shift, Slot } from '../../../utils/types';
import { useEffect, useMemo } from 'react';
const { Option } = Select;

interface SlotFormProps {
  usersAvailable: any[];
  isDependOnDepartment: boolean;
  slot?: PopulateSlot;
  shift: Shift;
  date: Date;
  departments: Department[];
  onSubmit: (values: Slot, update: boolean) => void;
  onCancel?: () => void;
}

const AssignSectionShift: React.FC<SlotFormProps> = observer(
  ({
    usersAvailable,
    isDependOnDepartment,
    slot,
    shift,
    date,
    departments,
    onSubmit,
    onCancel,
  }) => {
    const appState = useAppState();
    const [form] = Form.useForm();
    const departmentorgromSlot = useMemo(
      () => slot?.departmentResponsible?._id,
      [slot],
    );
    const usersFromSlot = useMemo(
      () => slot?.users.map((u) => u.username),
      [slot],
    );
    useEffect(() => {
      form.setFieldsValue({
        departmentResponsible: departmentorgromSlot,
        users: usersFromSlot,
      });
    }, [form, departmentorgromSlot, usersFromSlot]);

    const onFinish = (values: any) => {
      const processedValues = {
        ...values,
        shift: shift._id!,
        date: date.toString(),
        users: values.users || [],
        _id: slot?._id,
      };

      onSubmit(processedValues, slot ? true : false);
    };
    const canSelectOptions = useMemo(() => {
      return (
        appState.userInfo?.role === 'admin' ||
        appState.userInfo?.role === 'departmentHead'
      );
    }, [appState.userInfo?.role]);
    return (
      <div style={{ height: '100%', direction: 'rtl', borderRadius: 20 }}>
        <div
          style={{
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <Form
            form={form}
            layout="vertical"
            initialValues={{
              departmentResponsible: slot?.departmentResponsible?._id,
              users: usersFromSlot,
            }}
            onFinish={onFinish}
          >
            {isDependOnDepartment && (
              <Form.Item
                className="custom-label-color"
                name="departmentResponsible"
                label="מחלקה אחראית"
              >
                <Radio.Group className="radio-gr-bg">
                  {departments.map((m) => {
                    return (
                      <Radio.Button
                        // disabled={!canSelectOptions}
                        key={m._id}
                        value={m._id}
                      >
                        {m.name}
                      </Radio.Button>
                    );
                  })}
                </Radio.Group>
              </Form.Item>
            )}
            <Form.Item
              className="custom-label-color"
              name="users"
              label="משתמשים"
            >
              <Select
                style={{ width: '24vw' }}
                dropdownStyle={{ direction: 'rtl' }}
                mode="multiple"
                placeholder="בחר יוזר"
                filterOption={(input, option) => {
                  return (
                    option?.children
                      ?.toString()
                      .toLowerCase()
                      .includes(input.toLowerCase()) || false
                  );
                }}
              >
                {usersAvailable?.map((u) => {
                  const optionValue = u._id ? u._id : u.username;
                  const optionLabel = u.name;
                  return (
                    <Option key={optionValue} value={optionValue}>
                      {optionLabel}
                    </Option>
                  );
                })}
              </Select>
            </Form.Item>
            <Form.Item style={{ direction: 'rtl' }}>
              <Button type="primary" htmlType="submit">
                שמור
              </Button>
              {onCancel && (
                <Button style={{ marginLeft: 8 }} onClick={onCancel}>
                  בטל
                </Button>
              )}
            </Form.Item>
          </Form>
        </div>
      </div>
    );
  },
);
export default AssignSectionShift;
