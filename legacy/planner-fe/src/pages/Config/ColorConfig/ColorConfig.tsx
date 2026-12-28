import { useState, useEffect } from 'react';
import { Popover, Input, Button } from 'antd';
import styles from './ColorConfig.module.css';
import {
  hexToHue,
  hslToHex,
  hexToShort,
  alphaToHex,
  parseAlpha,
  isValidHex,
  normalizeHex,
} from './colorUtils';

interface ColorConfigProps {
  value: string;
  onChange: (value: string) => void;
  blocked?: boolean;
  chore?: boolean;
  onSave?: (color: string) => void;
}

const PRESETS = [
  { label: 'בהיר', colors: ['#FFF1F2', '#FDF2F8', '#FAF5FF', '#EEF2FF', '#EFF6FF', '#ECFEFF', '#ECFDF5', '#FFFBEB'] },
  { label: 'פסטל', colors: ['#FEE2E2', '#FCE7F3', '#F3E8FF', '#E0E7FF', '#DBEAFE', '#CFFAFE', '#D1FAE5', '#FEF3C7'] },
  { label: 'עמוק', colors: ['#FCA5A5', '#F9A8D4', '#C4B5FD', '#A5B4FC', '#93C5FD', '#67E8F9', '#6EE7B7', '#FCD34D'] },
  { label: 'כהה', colors: ['#F87171', '#F472B6', '#A78BFA', '#818CF8', '#60A5FA', '#22D3EE', '#34D399', '#FBBF24'] },
  { label: 'כהה עמוק', colors: ['#7F1D1D', '#831843', '#581C87', '#312E81', '#1E3A8A', '#164E63', '#065F46', '#92400E'] },
];

const BLOCKED_PRESETS = [
  { label: 'טבעי', colors: ['#A88070', '#B89BA8', '#9D8FB0', '#7A78A5', '#7591AD', '#8CB5B0', '#839A7A', '#B8A880'] },
];

const CHORE_PRESETS = [
  { label: 'טבעי', colors: ['#f0e2d0', '#ede4d8', '#e8dccf', '#e2d5c5', '#dfd0c1', '#d4c5b4', '#caa896', '#c4b0a3'] },
];

export default function ColorConfig({ value, onChange, blocked = false, chore = false, onSave }: ColorConfigProps) {
  const [open, setOpen] = useState<boolean>(false);
  const [show, setShow] = useState<boolean>(false);
  const [workingColor, setWorkingColor] = useState<string>(value);
  const [hexInput, setHexInput] = useState<string>('');
  const [alphaInput, setAlphaInput] = useState<string>('');

  useEffect(() => {
    setWorkingColor(value);
  }, [value]);

  useEffect(() => {
    if (open) {
      setHexInput(hexToShort(value.slice(0, 7)));
      setAlphaInput(Math.round(parseAlpha(value)).toString());
      setShow(false);
    }
  }, [open]);

  const getHue = () => hexToHue(workingColor.slice(0, 7));
  const getAlpha = () => parseAlpha(workingColor);

  const handleHueChange = (h: number) => {
    const alpha = workingColor.length === 9 ? workingColor.slice(7) : '';
    const newColor = hslToHex(h, 100, 50) + alpha;
    setWorkingColor(newColor);
    setHexInput('#' + hexToShort(newColor.slice(0, 7)));
    onChange(newColor);
  };

  const handleAlphaChange = (a: number) => {
    const rounded = Math.round(a);
    const newColor = workingColor.slice(0, 7) + alphaToHex(rounded);
    setWorkingColor(newColor);
    setAlphaInput(rounded.toString());
    onChange(newColor);
  };

  const handleHexInput = (input: string) => {
    setHexInput(input);
    let hex = input.startsWith('#') ? input : `#${input}`;
    if (isValidHex(hex)) {
      hex = normalizeHex(hex);
      setHexInput('#' + hex);
      const alpha = workingColor.length === 9 ? workingColor.slice(7) : '';
      const newColor = hex + alpha;
      setWorkingColor(newColor);
      onChange(newColor);
    } else {
      setWorkingColor(hex + (workingColor.length === 9 ? workingColor.slice(7) : ''));
      onChange(hex + (workingColor.length === 9 ? workingColor.slice(7) : ''));
    }
  };

  const handleHexBlur = () => {
    setHexInput('#' + hexToShort(workingColor.slice(0, 7)));  // ✅ Keep # prefix
  };
  const handleAlphaInput = (input: string) => {
    setAlphaInput(input);
    const a = Math.max(0, Math.min(100, +input || 0));
    const newColor = workingColor.slice(0, 7) + alphaToHex(a);
    setWorkingColor(newColor);
    onChange(newColor);
  };

  const handleAlphaBlur = () => {
    const a = Math.max(0, Math.min(100, +alphaInput || 0));
    const newColor = workingColor.slice(0, 7) + alphaToHex(a);
    setWorkingColor(newColor);
    setAlphaInput(a.toString());
    onChange(newColor);
  };

  const handlePresetClick = (c: string) => {
    const currentAlpha = workingColor.length === 9 ? workingColor.slice(7) : 'ff';
    const newColor = c + currentAlpha;
    setWorkingColor(newColor);
    setHexInput(hexToShort(c));
    setAlphaInput(Math.round(parseAlpha(newColor)).toString());
    onChange(newColor);
  };

  const handleSave = () => {
    onSave?.(workingColor);
    setOpen(false);
  };

  const handleCancel = () => {
    setWorkingColor(value);
    setOpen(false);
  };

  const allPresets = [
    ...(blocked ? BLOCKED_PRESETS : []),
    ...(chore ? CHORE_PRESETS : []),
    ...PRESETS,
  ];

  const previewColor = hslToHex(getHue(), 100, 50);

  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      trigger="click"
      placement="bottomLeft"
      content={
        <div className={styles.panel} dir="rtl">
          <div className={styles.presets}>
            {allPresets.map(preset => (
              <div key={preset.label} className={styles.group}>
                <div className={styles.groupLabel}>{preset.label}</div>
                <div className={styles.colors}>
                  {preset.colors.map(c => (
                    <button
                      key={c}
                      className={`${styles.swatch} ${workingColor === c ? styles.selected : ''} no-dark-btn`}
                      style={{ backgroundColor: c }}
                      onClick={() => handlePresetClick(c)}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
          <span className={styles.toggle} onClick={() => setShow(!show)}>
            התאמה אישית {show ? '▲' : '▼'}
          </span>
          {show && (
            <div className={styles.custom}>
              <div className={styles.row}>
                <div
                  className={styles.preview}
                  style={{ backgroundColor: previewColor, opacity: getAlpha() / 100 }}
                />
                <div className={styles.sliders}>
                  <input
                    type="range"
                    min={0}
                    max={360}
                    value={getHue()}
                    onChange={e => handleHueChange(+e.target.value)}
                    className={styles.hueRange}
                  />
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={getAlpha()}
                    onChange={e => handleAlphaChange(+e.target.value)}
                    className={styles.alphaRange}
                    style={{ '--alpha-color': previewColor } as React.CSSProperties}
                  />
                </div>
              </div>
              {/* <div className={styles.inputRow}>
                <Input
                  size="small"
                  value={hexInput}
                  onChange={e => handleHexInput(e.target.value)}
                  onBlur={handleHexBlur}
                  className={styles.rgbInput}
                />
                <Input
                  size="small"
                  value={alphaInput}
                  onChange={e => handleAlphaInput(e.target.value)}
                  onBlur={handleAlphaBlur}
                  className={styles.alphaInput}
                  suffix="%"
                />
              </div> */}
            </div>
          )}
          {blocked && (
            <div className={styles.saveCancelRow}>
              <Button size="small" onClick={handleCancel}>ביטול</Button>
              <Button type="primary" size="small" onClick={handleSave}>שמור</Button>
            </div>
          )}
        </div>
      }
    >
      <div className={styles.trigger}>
        <div className={styles.swatch} style={{ backgroundColor: workingColor }} />
      </div>
    </Popover>
  );
}