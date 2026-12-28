import { Button, Tooltip } from 'antd';
import { CalendarFilled, CalendarOutlined } from '@ant-design/icons';
import { getTextColor } from '../../../utils/getTextColor';

interface IsFullyDayProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  backgroundColor: string;
}

export default function IsFullyDayConfig({
  checked,
  onChange,
  disabled,
  backgroundColor,
}: IsFullyDayProps) {
  const checkedBgColor = checked ? backgroundColor : '#f3f4f6d4';
const iconColor = getTextColor(checkedBgColor)
  
  return (
    <Tooltip title="יום מלא">
      <Button
        onClick={() => onChange(!checked)}
        disabled={disabled}
        style={{
          width: '0.8vw',
          backgroundColor: checkedBgColor,
          border: 'gray',
        }}
      >
        {checked ? (
          <CalendarFilled style={{ color: iconColor }} />
        ) : (
          <CalendarOutlined style={{ color: iconColor }} />
        )}
      </Button>
    </Tooltip>
  );
}