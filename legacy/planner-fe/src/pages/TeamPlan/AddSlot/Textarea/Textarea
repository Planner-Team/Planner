import React, { useEffect, useRef } from 'react';
import styles from './Textarea.module.css';

interface Props {
  placeholder?: string;
  value?: string;
  onChange?: (value: string) => void;
  style?:{wrap:React.CSSProperties,area:React.CSSProperties,span:React.CSSProperties}
}

const Textarea: React.FC<Props> = ({
  placeholder = 'תיאור המשמרת (אופציונלי)',
  value = '',
  onChange,
  style
}) => {
  const inputRef = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.focus();
    }
  }, []);
  return (
    <div className={styles['textarea-wrapper']} style={style?.wrap}>
      <textarea
        ref={inputRef}
        value={value}
        onChange={(e) => onChange?.(e.target.value)}
        onInput={(e) => {
          const el = e.target as HTMLTextAreaElement;
          el.style.height = 'auto';
          el.style.height = `${el.scrollHeight + 2}px`;
        }}
        placeholder={placeholder}
        className={styles['textarea-input']}
        style={style?.area}
      />
      <span className={styles['textarea-underline']} style={style?.span}></span>
    </div>
  );
};

export default Textarea;
