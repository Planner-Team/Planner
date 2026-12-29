import { Input } from 'antd';
import styles from './TitleInputConfing.module.css';

interface TitleInputProps {
  disabled: boolean;
  value: string;
  onChange: (value: string) => void;
  type: string;
}
export default function TitleInputConfing({
  disabled,
  value,
  onChange,
  type,
}: TitleInputProps) {
  const getTypeInHebrew = (type: string) => {
    switch (type) {
      case 'shift':
        return 'משמרת';
      case 'chore':
        return 'מטלה';
      case 'absence':
        return 'חופשה';
      default:
        return 'Unknown type';
    }
  };
  const typeInHebrew = getTypeInHebrew(type);

  return (
    <Input
      value={value}
      disabled={disabled}
      maxLength={25}
      showCount={{
        formatter: ({ count, maxLength }) => `${maxLength} / ${count}`,
      }}
      onChange={(e) => onChange(e.target.value)}
      className={styles.titleField}
      placeholder={`שם ${typeInHebrew}`}
    />
  );
}
