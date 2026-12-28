import { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { Shift, Team } from '../../../utils/types';
import { Button, ConfigProvider, Popconfirm, notification, Select } from 'antd';
import { EditOutlined } from '@ant-design/icons';
import { observer } from 'mobx-react';
import { useAppState } from '../../../state/appState';
import { getTextColor } from '../../../utils/getTextColor';
import TitleInputConfing from '../TitleInputConfing/TitleInputConfing';
import NotesInputConfig from '../NotesInputConfig/NotesInputConfig';
import DayCheckboxConfig from '../DayCheckboxConfig/DayCheckboxConfig';
import TimeInputConfig from '../TimeInputConfig/TimeInputConfig';
import IsFullyDayConfig from '../IsFullyDayConfig/IsFullyDayConfig';
import ColorConfig from '../ColorConfig/ColorConfig';
import { ShiftSubType } from '../ShiftsContainerConfig/ShiftsContainerConfig';
import ShiftCardView from './ShiftCardView';
import styles from './ShiftCard.module.css';
import {
  ONBOARDING_SHIFT_PREFILL_EVENT,
  ONBOARDING_SHIFT_SAVE_EVENT,
  OnboardingShiftValues,
} from '../../../components/Tour/onboardingTour';

interface ShiftCardProps {
  shift: Shift;
  type?: string;
  index: number;
  activeShiftTypeTab: ShiftSubType;
  onShiftChange: (index: number, field: keyof Shift, value: unknown) => void;
  onSave: (shift: Shift) => void;
  onDelete: (shiftId: string | undefined) => void;
  onCancelNewShift: () => void;
  updateShiftArchives: (
    shift: Shift | undefined,
    archives: boolean,
  ) => Promise<void>;
  sortableListeners?: React.HTMLAttributes<HTMLDivElement>;
}

const ShiftCard = observer(({
  shift,
  type,
  activeShiftTypeTab,
  onSave,
  onDelete,
  onCancelNewShift,
  updateShiftArchives,
  sortableListeners,
}: ShiftCardProps) => {
  const [localShift, setLocalShift] = useState<Partial<Shift>>({
    ...shift,
    daysOfWeek: shift.daysOfWeek || [],
  });
  const [isEditingOpen, setIsEditingOpen] = useState<boolean>(!shift._id);
  const [editing, setEditing] = useState<boolean>(false);
  const [validationErrors, setValidationErrors] = useState<Record<string, boolean>>({});
  const cardRef = useRef<HTMLDivElement>(null);
  // Latest save handler, so the onboarding tour can trigger a save directly
  // (skipping the Popconfirm) while still using the current local form state.
  const saveHandlerRef = useRef<() => void>(() => {});

  const appState = useAppState();
  const location = useLocation(); 

  const bgColor = shift.color || '#3b82f6';
  const textColor = getTextColor(bgColor);
  const elementColor = shift.color ? shift.color : '#3b82f6';

  const shiftIsShift = shift.type === 'shift';
  const showDays = shiftIsShift && !shift.nonRecurring;
  const showTeamSelect = shiftIsShift && shift.isDepartment;
  const orderNumber = shift.prioritization ?? '—';
  const startTime = localShift.isFullDay ? '00:00' : (localShift.startTime ?? '');
  const endTime = localShift.isFullDay ? '23:59' : (localShift.endTime ?? '');

  const isTeamLead = appState.userInfo?.role === 'teamLead';
  const canEdit = !shift.archives && !shift.blocked && !(shift.isDepartment && isTeamLead);
  // Stable keys so parent re-renders (which hand the new-shift card a fresh
  // object every time) don't reset the local form state / tour prefill.
  const shiftDaysKey = (shift.daysOfWeek || []).join(',');
  const shiftTeamKey = (shift.team || [])
    .map((t) => (typeof t === 'string' ? t : (t as Team)._id ?? (t as Team).name))
    .join(',');

  const SHIFT_TYPE_LABELS = {
    regular: 'קבועה',
    nonRecurring: 'אופציונלית',
    department: 'מחלקה',
  } as const;

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const editShiftId = params.get('editShift');
    if (editShiftId && shift._id && editShiftId === shift._id.toString()) {
      setIsEditingOpen(true);
      setEditing(true);
    }
  }, [location.search, shift._id]);

  useEffect(() => {
    if (isEditingOpen && cardRef.current) {
      setTimeout(() => {
        cardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
      }, 100);
    }
  }, [isEditingOpen]);

  useEffect(() => {
    // Onboarding tour save request: only the transient "new shift" card
    // listens, and it invokes the same validation + onSave path as the button.
    if (shift._id) return undefined;
    const handleSaveRequest = () => saveHandlerRef.current();
    window.addEventListener(ONBOARDING_SHIFT_SAVE_EVENT, handleSaveRequest);
    return () =>
      window.removeEventListener(
        ONBOARDING_SHIFT_SAVE_EVENT,
        handleSaveRequest,
      );
  }, [shift._id]);

  useEffect(() => {
    // Onboarding tour prefill: only the transient "new shift" card listens.
    if (shift._id) return undefined;
    const handlePrefill = (event: Event) => {
      const values = (event as CustomEvent<OnboardingShiftValues>).detail;
      if (!values) return;
      setLocalShift((prev) => ({
        ...prev,
        title: values.title,
        color: values.color,
        startTime: values.startTime,
        endTime: values.endTime,
        isFullDay: values.isFullDay,
        daysOfWeek: values.daysOfWeek,
        notes: values.notes,
        staffing: values.staffing,
        nonRecurring: values.nonRecurring,
      }));
      setValidationErrors({});
    };
    window.addEventListener(ONBOARDING_SHIFT_PREFILL_EVENT, handlePrefill);
    return () =>
      window.removeEventListener(ONBOARDING_SHIFT_PREFILL_EVENT, handlePrefill);
  }, [shift._id]);

  useEffect(() => {
    const teamNames = (shift.team || []).map((t) => {
      if (typeof t === 'string') {
        const team = appState.myTeams.find((team) => team._id === t);
        return team?.name || t;
      }
      return (t as Team).name;
    });
    setLocalShift({
      ...shift,
      daysOfWeek: shift.daysOfWeek || [],
      team: teamNames,
    });
  }, [
    shift._id,
    shift.title,
    shift.color,
    shift.startTime,
    shift.endTime,
    shift.isFullDay,
    shiftDaysKey,
    shiftTeamKey,
    shift.notes,
    shift.staffing,
    shift.nonRecurring,
    shift.isDepartment,
    appState.myTeams,
  ]);

    const handleInputChange = (field: keyof Shift, value: unknown) => {
      setLocalShift((prev) => ({ ...prev, [field]: value }));
    };

    const handleDaysChange = (updatedDays: string[]) => {
      handleInputChange('daysOfWeek', updatedDays);
    };

    const handleTeamsChange = (updatedTeams: string[]) => {
      handleInputChange('team', updatedTeams);
    };

    const getTeamNames = (): string[] => (localShift.team as string[]) || [];

    const getTeamIds = (): string[] => {
      return (
        ((localShift.team as string[])
          ?.map(
            (name: string) =>
              appState.myTeams.find((t) => t.name === name)?._id,
          )
          .filter(Boolean) as string[]) || []
      );
    };

    const isFormValidShift = () => {
      return (
        localShift.title?.trim() !== '' &&
        localShift.startTime !== '' &&
        localShift.endTime !== '' &&
        (localShift.nonRecurring ||
          (localShift.daysOfWeek as string[])?.length > 0) &&
        (localShift.team as string[])?.length > 0 &&
        localShift.color !== ''
      );
    };

    const isFormValid = () => {
      return (
        localShift.title?.trim() !== '' &&
        localShift.startTime !== '' &&
        localShift.endTime !== '' &&
        localShift.color !== ''
      );
    };

    const handleSave = () => {
      if (shiftIsShift) {
        if (isFormValidShift()) {
          const teamIds = getTeamIds();
          const shiftToSave = {
            ...localShift,
            team: teamIds,
            nonRecurring: activeShiftTypeTab === 'nonRecurring',
          } as Shift;
          onSave(shiftToSave);
          setIsEditingOpen(false);
          if (!editing) {
            notification.success({ message: 'השורה נשמרה בהצלחה' });
          }
        } else {
          setValidationErrors({
            title: !localShift.title?.trim(),
            startTime: !localShift.startTime,
            endTime: !localShift.endTime,
            daysOfWeek:
              !localShift.nonRecurring &&
              (localShift.daysOfWeek as string[])?.length === 0,
            team: (localShift.team as string[])?.length === 0,
          });
          notification.error({ message: 'מלא את כל השדות המבוקשים בשורה' });
        }
      } else {
        if (isFormValid()) {
          const teamIds = getTeamIds();
          onSave({ ...localShift, team: teamIds } as Shift);
          setIsEditingOpen(false);
        } else {
          notification.error({ message: 'מלא את כל השדות המבוקשים בשורה' });
        }
      }
    };

    const handleColorChange = (newColor: string) => {
      handleInputChange('color', newColor);
    };

    const handleCancel = () => {
      const teamNames = (shift.team || []).map((t) => {
        if (typeof t === 'string') {
          const team = appState.myTeams.find((team) => team._id === t);
          return team?.name || t;
        }
        return (t as Team).name;
      });
      setLocalShift({
        ...shift,
        daysOfWeek: shift.daysOfWeek || [],
        team: teamNames,
      });
      setIsEditingOpen(false);
      onCancelNewShift();
    };

    const handleEdit = () => {
      setIsEditingOpen(true);
      setEditing(true);
    };

    const handleFullDayChange = (checked: boolean) => {
      if (checked) {
        // If either time is empty, fill it
        if (!localShift.startTime || !localShift.endTime) {
          setLocalShift({
            ...localShift,
            isFullDay: true,
            startTime: localShift.startTime || '00:00',
            endTime: localShift.endTime || '23:59',
          });
        } else {
          handleInputChange('isFullDay', true);
        }
      } else {
        handleInputChange('isFullDay', false);
      }
    };

    const handleArchive = async () => {
      const teamIds = getTeamIds();
      const shiftToUpdate = { ...localShift, team: teamIds } as Shift;
      await updateShiftArchives(shiftToUpdate, true);
    };

    const handleRestore = async () => {
      const teamIds = getTeamIds();
      const shiftToUpdate = { ...localShift, team: teamIds } as Shift;
      await updateShiftArchives(shiftToUpdate, false);
    };

    saveHandlerRef.current = handleSave;

    if (!isEditingOpen) {
      return (
        <ShiftCardView
          shift={shift}
          localShift={localShift}
          type={type}
          sortableListeners={sortableListeners}
          onEdit={canEdit ? handleEdit : () => {}}
          onSave={onSave}
          onDelete={onDelete}
          onArchive={handleArchive}
          onRestore={handleRestore}
          onColorChange={(color) => handleInputChange('color', color)}
          onColorSave={(color) => {
            handleInputChange('color', color);
            const teamIds = getTeamIds();
            onSave({ ...localShift, color, team: teamIds } as Shift);
          }}
        />
      );
    }

    return (
      <ConfigProvider theme={{ components: { Slider: { dotSize: 12 } } }}>
        <div ref={cardRef} className={styles.card}>
          <div
            className={styles.editHeader}
            style={{ backgroundColor: bgColor, color: textColor }}
          >
            <EditOutlined style={{ fontSize: '1.3rem' }} />
            <div className={styles.editHeaderContent}>
              <h3 className={styles.editTitle}>עריכת משמרת</h3>
              <span className={styles.editSubtitle}>
                {localShift.title || 'ללא שם'}
              </span>
            </div>
            {shiftIsShift && (
              <div
                className={styles.orderBadge}
                style={{ backgroundColor: elementColor, color: textColor }}
              >
                #{orderNumber}
              </div>
            )}
          </div>

          <div className={styles.editBody} data-tour="config-shift-edit-body">
            {activeShiftTypeTab && shiftIsShift && (
              <div className={styles.shiftTypeIndicator}>
                <span>סוג המשמרת:</span>
                <span style={{ fontWeight: 600 }}>
                  {SHIFT_TYPE_LABELS[activeShiftTypeTab]}
                </span>
              </div>
            )}

            {/* Section: Basic Info - Color and Title */}
            <div className={styles.basicInfoRow}>
              <div className={styles.colorField}>
                <ColorConfig
                  value={localShift.color ?? '#26bfbf'}
                  onChange={handleColorChange}
                  chore={localShift.type === 'chore'}
                />
              </div>
              <div
                className={`${styles.titleField} ${validationErrors.title ? styles.errorInput : ''}`}
              >
                <TitleInputConfing
                  value={localShift.title ?? ''}
                  disabled={localShift.blocked ?? false}
                  onChange={(v) => handleInputChange('title', v)}
                  type={shift.type}
                />
              </div>
            </div>

            {/* Section: Time & Staffing */}
            <div className={styles.editSection}>
              <div className={styles.timeStaffingRow}>
                <div className={styles.timeField}>
                  <label className={styles.inputLabel}>שעות</label>
                  <TimeInputConfig
                    startTime={startTime}
                    endTime={endTime}
                    onChangeStartTime={(v) => handleInputChange('startTime', v)}
                    onChangeEndTime={(v) => handleInputChange('endTime', v)}
                    disabled={localShift.isFullDay}
                    hasError={
                      validationErrors.startTime || validationErrors.endTime
                    }
                  />
                </div>
                <div className={styles.fullDayField}>
                  <IsFullyDayConfig
                    checked={localShift.isFullDay ?? false}
                    onChange={handleFullDayChange}
                    disabled={!isEditingOpen}
                    backgroundColor={bgColor}
                  />
                </div>
                {shiftIsShift && (
                  <div className={styles.staffingField}>
                    <label className={styles.inputLabel}>כוח אדם מינימלי</label>
                    <input
                      type="number"
                      min={0}
                      max={30}
                      step={1}
                      value={localShift.staffing ?? 0}
                      onChange={(e) => {
                        const val =
                          e.target.value === ''
                            ? 0
                            : parseInt(e.target.value, 10);
                        handleInputChange(
                          'staffing',
                          Number.isNaN(val)
                            ? 0
                            : Math.min(Math.max(val, 0), 30),
                        );
                      }}
                      className={styles.staffingInput}
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Section: Schedule */}
            {showDays && (
              <div
                className={`${styles.editSection} ${validationErrors.daysOfWeek ? styles.errorInput : ''}`}
              >
                <DayCheckboxConfig
                  days={(localShift.daysOfWeek as string[]) ?? []}
                  onDayChange={handleDaysChange}
                  isEditable
                  backgroundColor={bgColor}
                  hasError={validationErrors.daysOfWeek}
                />
              </div>
            )}

            {/* Section: Teams */}
            {showTeamSelect && (
              <div
                className={`${styles.editSection} ${validationErrors.team ? styles.errorInput : ''}`}
              >
                <div className={styles.editSectionTitle}>צוותים</div>
                <Select
                  value={getTeamNames()}
                  mode="multiple"
                  style={{ width: '100%' }}
                  onChange={handleTeamsChange}
                  placeholder="בחר צוותים..."
                  className={styles.editSelect}
                >
                  {appState.myTeams.map((t) => (
                    <Select.Option value={t.name} key={t.name}>
                      {t.name}
                    </Select.Option>
                  ))}
                </Select>
              </div>
            )}

            <div className={styles.editSectionWithLabel}>
              <NotesInputConfig
                value={localShift.notes ?? ''}
                onChange={(v) => handleInputChange('notes', v)}
              />
            </div>
          </div>

        <div className={styles.editFooter}>
          <Popconfirm
            title="?האם אתה בטוח שאתה רוצה לשמור את השינויים"
            onConfirm={handleSave}
            okText="כן"
            cancelText="ביטול"
            okButtonProps={{
              className: 'no-dark-btn',
              style: { backgroundColor: bgColor, color: textColor },
            }}
            cancelButtonProps={{
              className: 'no-dark-btn',
              style: { backgroundColor: 'transparent', color: 'inherit', border: '1px solid #d9d9d9' },
            }}
          >
            <Button
              type="primary"
              className={`${styles.editBtnSave} no-dark-btn`}
              style={{ backgroundColor: bgColor, color: textColor }}
              data-tour="config-shift-save"
            >
              שמור שינויים
            </Button>
          </Popconfirm>
          <Popconfirm
            title="?האם אתה בטוח שאתה רוצה לבטל את העריכה"
            onConfirm={handleCancel}
            okText="כן"
            cancelText="ביטול"
            okButtonProps={{
              className: 'no-dark-btn',
              style: { backgroundColor: bgColor, color: textColor },
            }}
            cancelButtonProps={{
              className: 'no-dark-btn',
              style: {
                backgroundColor: 'transparent',
                color: '#374151',
                border: '1px solid #d9d9d9',
              },
            }}
          >
            <Button className={`${styles.editBtnCancel} no-dark-btn`}>בטל</Button>
          </Popconfirm>
        </div>
      </div>
    </ConfigProvider>
  );
});

export default ShiftCard;
