import React from 'react';
import {
  Form,
  Input,
  Select,
  Checkbox,
  DatePicker,
  Button,
  Row,
  Col,
  InputNumber,
  Switch,
  Typography,
  TimePicker,
} from 'antd';
import {
  UserOutlined,
  CalendarOutlined,
  ClockCircleOutlined,
  FlagOutlined,
  TeamOutlined,
} from '@ant-design/icons';
import { Shift } from '../../utils/types';

const { Option } = Select;
const { Title } = Typography;

interface ShiftFormProps {
  shift?: Shift;
  onSubmit: (values: Shift) => void;
  onCancel?: () => void;
}
const format = 'HH:mm';

const ShiftForm: React.FC<ShiftFormProps> = ({ shift, onSubmit, onCancel }) => {
  const [form] = Form.useForm();

  const onFinish = (values: any) => {
    const processedValues = {
      ...values,
      type: 'shift',
      isFullDay: false,
      isActive: true,
      archives: false,
      startTime: values.startTime?.format('HH:mm'),
      endTime: values.endTime?.format('HH:mm'),
      daysOfWeek: values.daysOfWeek || [],
      team: values.team || [],
      dailyTasks: values.dailyTasks || [],
      issection: true,
      nonRecurring: false,
      isOperational: false,
      isDepartment: false,
      scaleValue: 1,
    };

    onSubmit(processedValues);
  };

  return (
    <Form
      form={form}
      layout="vertical"
      initialValues={shift}
      onFinish={onFinish}
    >
      <Title level={4}>Basic information</Title>

      <Row gutter={16}>
        <Col span={12}>
          <Form.Item
            name="title"
            label="Title"
            rules={[{ required: true, message: 'Enter a title' }]}
          >
            <Input prefix={<UserOutlined />} placeholder="Title" />
          </Form.Item>
        </Col>

        <Col span={12}>
          <Form.Item
            name="color"
            label="Color"
            rules={[{ required: true, message: 'Enter a color' }]}
          >
            <Input type="color" placeholder="Color" />
          </Form.Item>
        </Col>
      </Row>

      <Title level={4}>Planning</Title>

      <Row gutter={16}>
        <Col span={12}>
          <Form.Item
            name="startTime"
            label="Start time"
            rules={[
              {
                required: true,
                message: 'Select start time',
              },
            ]}
          >
            <TimePicker
              format={format}
              placeholder="Start time"
              changeOnScroll
              use12Hours={false}
            />
          </Form.Item>
        </Col>

        <Col span={12}>
          <Form.Item
            name="endTime"
            label="end time"
            rules={[
              {
                required: true,
                message: 'select endTime',
              },
            ]}
          >
            <TimePicker
              format={format}
              placeholder="Start time"
              changeOnScroll
              use12Hours={false}
            />
          </Form.Item>
        </Col>
      </Row>

      <Row gutter={16}>
        <Col span={12}>
          <Form.Item name="daysOfWeek" label="week days">
            <Select mode="multiple" placeholder="select days">
              <Option value="sunday">ראשון</Option>
              <Option value="monday">שני</Option>
              <Option value="tuesday">שלישי</Option>
              <Option value="wednesday">רביעי</Option>
              <Option value="thursday">חמישי</Option>
              <Option value="friday">שישי</Option>
              <Option value="saturday">שבת</Option>
            </Select>
          </Form.Item>
        </Col>
      </Row>

      <Row gutter={16}>
        <Col span={12}>
          <Form.Item name="section" label="section">
            <Input placeholder="section name" />
          </Form.Item>
        </Col>
      </Row>

      <Form.Item>
        <Button type="primary" htmlType="submit">
          SAVE
        </Button>
        {onCancel && (
          <Button style={{ marginLeft: 8 }} onClick={onCancel}>
            CANCEL
          </Button>
        )}
      </Form.Item>
    </Form>
  );
};

export default ShiftForm;
