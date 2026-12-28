import { Checkbox, ConfigProvider, Input, InputRef, Tooltip } from 'antd';
import React, { useEffect, useRef, useState } from 'react';
import { BsTrash } from 'react-icons/bs';
import styles from './taskInput.module.css';
import { EditOutlined } from '@ant-design/icons';

type TaskInputProps = {
  value: string;
  checked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  disabled?: boolean;
  editable?: boolean;
  placeholder?: string;
  onEnterPress: (newValue?: string) => void;
  onDelete?: () => void;
  defaultEditing?: boolean;
  onEditEnd?: () => void;
  tourTarget?: boolean;
  /** Keep editing with an empty field after Enter, to add another item. */
  continueOnEnter?: boolean;
  /** Don't close the editor on blur (the tour highlights this input). */
  stayOpen?: boolean;
};

const TaskInput = ({
  value,
  checked = false,
  onCheckedChange,
  editable = true,
  placeholder = 'הוסף משימה...',
  onEnterPress,
  onDelete,
  defaultEditing = false,
  onEditEnd,
  tourTarget = false,
  continueOnEnter = false,
  stayOpen = false,
}: TaskInputProps) => {
  const [isEditing, setIsEditing] = useState<boolean>(() => defaultEditing && editable);
  const [inputValue, setInputValue] = useState(value);
  const inputRef = useRef<InputRef>(null);
  const prevValueRef = useRef(value);

  useEffect(() => {
    if (!editable) {
      setIsEditing(false);
    }
  }, [editable]);

  useEffect(() => {
    setInputValue(value);
    prevValueRef.current = value;
  }, [value]);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const handleSave = () => {
    const trimmed = inputValue.trim();
    if (trimmed !== prevValueRef.current && trimmed) {
      onEnterPress(trimmed);
      prevValueRef.current = trimmed;
    }
    setInputValue(trimmed || value);
    setIsEditing(false);
    onEditEnd?.();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.stopPropagation();
      if (continueOnEnter) {
        const trimmed = inputValue.trim();
        if (!trimmed) return;
        onEnterPress(trimmed);
        setInputValue('');
        prevValueRef.current = '';
        inputRef.current?.focus();
        return;
      }
      handleSave();
    } else if (e.key === 'Escape') {
      if (stayOpen) return;
      e.stopPropagation();
      setInputValue(value);
      setIsEditing(false);
      onEditEnd?.();
    }
  };

  const handleBlur = () => {
    if (stayOpen) {
      // Keep the editor mounted while the tour highlights it; still save any
      // typed text the same way Enter does.
      const trimmed = inputValue.trim();
      if (trimmed) {
        onEnterPress(trimmed);
        setInputValue('');
        prevValueRef.current = '';
      }
      return;
    }
    handleSave();
  };

  return (
    <div
      className={`${styles.container} containerColor`}
      data-tour={tourTarget ? 'tour-new-task-input' : undefined}
    >
      <div className={styles.subContainer}>
        <ConfigProvider theme={{ components: { Checkbox: { colorBgContainer: 'transparent' } } }}>
          <Checkbox
            checked={checked}
            onChange={(e) => {
              e.stopPropagation();
              onCheckedChange?.(e.target.checked);
            }}
          />
        </ConfigProvider>

        {isEditing ? (
          <Input
            ref={inputRef}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            onClick={(e) => e.stopPropagation()}
            placeholder={placeholder}
            className={styles.input}
            onBlur={handleBlur}
            maxLength={30}
          />
        ) : (
          <div
            className={styles.displayMode}
            onClick={(e) => {
              if (editable) {
                e.stopPropagation();
                setIsEditing(true);
              }
            }}
            role={editable ? 'button' : undefined}
            tabIndex={editable ? 0 : undefined}
            onKeyDown={(e) => {
              if ((e.key === 'Enter' || e.key === ' ') && editable) {
                e.stopPropagation();
                setIsEditing(true);
              }
            }}
          >
            <span className={styles.taskText}>{value || placeholder}</span>
            {editable && <EditOutlined className={styles.editIcon} />}
          </div>
        )}
      </div>

      {onDelete && editable && (
        <div className={styles.deleteContainer}>
          <Tooltip title="מחק משימה">
            <BsTrash
              className={styles.deleteIcon}
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
              role="button"
              tabIndex={0}
            />
          </Tooltip>
        </div>
      )}
    </div>
  );
};

export default TaskInput;