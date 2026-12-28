import { Input } from 'antd';
import styles from './NotesInputConfig.module.css';

interface NotesInputProps {
  value: string;
  onChange: (value: string) => void;
}

export default function NotesInputConfig({ value, onChange }: NotesInputProps) {
  return (
    <Input
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder="הערות"
      className={styles.notesField}
      maxLength={30}
      showCount={{
        formatter: ({ count, maxLength }) => `${maxLength} / ${count}`,
      }}
    />
  );
}
