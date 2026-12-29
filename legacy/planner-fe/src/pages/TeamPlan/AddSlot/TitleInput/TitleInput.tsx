import React, { useEffect, useRef } from 'react';
import styles from './Titleinput.module.css';

interface Props {
  placeholder?: string;
  value?: string;
  onChange?: (value: string) => void;
}

const TitleInput: React.FC<Props> = ({
  placeholder = 'כותרת',
  value = '',
  onChange,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  return (
    <div className={styles['title-wrapper']}>
      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={(e) => onChange?.(e.target.value)}
        placeholder={placeholder}
        className={styles['title-input']}
      />
    </div>
  );
};

export default TitleInput;
