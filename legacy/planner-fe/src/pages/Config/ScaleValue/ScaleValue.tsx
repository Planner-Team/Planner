import React, { useEffect, useRef } from 'react';
import styles from './ScaleValue.module.css';
import { getElementColor, getTextColor } from '../../../utils/getTextColor';

interface Props {
  value: number;
  onChange: (v: number) => void;
  color?: string;
  textColor?: string;
  isOpen: boolean;
  onClose: () => void;
}

const ScaleValue = ({
  value,
  onChange,
  color = '#3b82f6',
  textColor = '#fff',
  isOpen,
  onClose,
}: Props) => {
  const values = [0, 0.5, 1, 1.5, 2];
  const ref = useRef<HTMLDivElement>(null);
  const elementColor = getElementColor(color); 
  const elementTextColor = getTextColor(elementColor);
  const adjustedColor = color.replace(/^#([a-f\d]{6})([a-f\d]{2})$/i, '#$1');
  // The panel itself uses the shift color, so giving the active dot the same
  // color makes the selected value indistinguishable. Use a contrasting fill.
  const activeBackground = textColor === 'white' ? '#ffffff' : '#1f1f1f';
  const activeTextColor = textColor === 'white' ? '#1f1f1f' : '#ffffff';

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (isOpen && ref.current && !ref.current.contains(e.target as Node)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [isOpen, onClose]);

  return (
    <div
      ref={ref}
      className={`${styles.panel} ${isOpen ? styles.open : ''} no-dark-btn`}
      style={{ backgroundColor: color }} 
    >
      {values.map((v, i) => (
        <React.Fragment key={v}>
          <button
            data-darkreader-exclude

            title={`ניקוד: ${v}`}
            className={`${styles.dot} ${value === v ? styles.active : ''} scale-value-dot no-dark-btn`}
            style={{
              backgroundColor:
                value === v ? activeBackground : 'transparent',
              borderColor: value === v ? activeBackground : '#fff',
              color: value === v ? activeTextColor : elementTextColor,
            }}
            onClick={() => onChange(v)}
          >
            {v}
          </button>
          {i < values.length - 1 && <div className={styles.line} />}
        </React.Fragment>
      ))}
    </div>
  );
};

export default ScaleValue;