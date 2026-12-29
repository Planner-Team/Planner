import * as React from 'react';
import styles from './ColorPicker.module.css';
interface ColorPickerProps {
  onChange: (color: string) => void;
  selectedColor: string;
}

const ColorPicker: React.FC<ColorPickerProps> = ({
  onChange,
  selectedColor,
}) => {
  const colors = [
    '#FFC107',
    '#2196F3',
    '#FF9800',
    '#4CAF50',
    '#9C27B0',
    '#F44336',
  ];

  return (
    <div className={styles['color-picker']}>
      {colors.map((color, index) => (
        <div
          key={index}
          className={
            styles['color-picker-color'] +
            (color === selectedColor ? ' ' + styles['selected'] : '')
          }
          style={{ backgroundColor: color }}
          onClick={() => onChange?.(color)}
        />
      ))}
    </div>
  );
};

export default ColorPicker;
