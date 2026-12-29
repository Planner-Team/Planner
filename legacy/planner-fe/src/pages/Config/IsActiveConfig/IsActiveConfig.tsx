import { Switch, Tooltip } from 'antd';
import { CloseOutlined, CheckOutlined } from '@ant-design/icons';

interface ActiveProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
}
export default function IsActiveConfig({ checked, onChange }: ActiveProps) {
  return (
    <Tooltip title="שורה פעילה">
      <Switch
        checkedChildren={<CheckOutlined />}
        unCheckedChildren={<CloseOutlined />}
        checked={checked}
        onChange={onChange}
      />
    </Tooltip>
  );
}
