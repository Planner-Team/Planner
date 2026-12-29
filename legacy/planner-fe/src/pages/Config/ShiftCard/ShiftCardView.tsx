import { useState } from 'react';
import { Button, Tooltip, Popconfirm, Modal } from 'antd';
import {
  EditOutlined,
  DeleteOutlined,
  InboxOutlined,
  StarFilled,
  StarOutlined,
  CalendarOutlined,
  ClockCircleOutlined,
} from '@ant-design/icons';
import { Shift, Team } from '../../../utils/types';
import { getElementColor, getTextColor } from '../../../utils/getTextColor';
import DayCheckboxConfig from '../DayCheckboxConfig/DayCheckboxConfig';
import StaticTasksModal from './StaticTasksModal';
import styles from './ShiftCard.module.css';
import { DragHandle } from '../DragHandle/DragHandle';
import { ReactComponent as SliderIcon } from '../../../media/Definitions/prime_sort-amount-up2.svg';

import { useAppState } from '../../../state/appState';
import ScaleValue from '../ScaleValue/ScaleValue';
import frame from '../../../media/task/Frame.svg';
import { ReactComponent as FrameIcon } from '../../../media/task/Frame.svg';
import ReloadArchive from '../../../media/Definitions/reload-outline.svg';
import ColorConfig from '../ColorConfig/ColorConfig';

interface ShiftCardViewProps {
  shift: Shift;
  localShift?: Partial<Shift>;
  type?: string;
  sortableListeners?: React.HTMLAttributes<HTMLDivElement>;
  onEdit: () => void;
  onSave: (shift: Shift) => void;
  onDelete: (shiftId: string | undefined) => void;
  onArchive: () => void;
  onRestore: () => void;
  onColorChange?: (color: string) => void;
  onColorSave?: (color: string) => void;
}

const ShiftCardView = ({
  shift,
  localShift,
  type,
  sortableListeners,
  onEdit,
  onSave,
  onDelete,
  onArchive,
  onRestore,
  onColorChange,
  onColorSave,
}: ShiftCardViewProps) => {
  const [modalStaticTasks, setModalStaticTasks] = useState<boolean>(false);
  const [sliderPopoverVisible, setSliderPopoverVisible] =
    useState<boolean>(false);
  const appState = useAppState();

  const bgColor = shift.color || '#3b82f6';
  const textColor = getTextColor(bgColor);
  const elementColor = getElementColor(bgColor);
  const shiftIsShift = shift.type === 'shift';
  const showDays = shiftIsShift && !shift.nonRecurring;
  const showOrder =
    !shift.nonRecurring && !shift.isDepartment && !shift.archives && shiftIsShift;
  const orderNumber = shift.prioritization ?? '—';

  const isAdmin = appState.userInfo?.role === 'admin';
  const isTeamLead = appState.userInfo?.role === 'teamLead';
  const showScaleValue =
    (((isAdmin || isTeamLead) && type === 'shift') ||
      type === 'shiftConstant') &&
    !shift.archives;
  const canEdit =
    !shift.archives && !shift.blocked && !(shift.isDepartment && isTeamLead);
  const canDelete = isAdmin && !shift.archives && !shift.blocked;
  const canArchive = !shift.blocked && !(shift.isDepartment && isTeamLead);

  const handleStarClick = () => {
    const updatedShift = { ...shift, isOperational: !shift.isOperational };
    onSave(updatedShift);
  };

  const handleSliderChange = (value: number) => {
    const updatedShift = { ...shift, scaleValue: value };
    onSave(updatedShift);
  };

  const handleColorChange = (color: string) => {
    if (onColorChange) {
      onColorChange(color);
    }
  };

  const handleColorSave = (color: string) => {
    if (onColorSave) {
      onColorSave(color);
    }
  };

  return (
    <div className={styles.card} data-tour="config-shift-card">
      <div
        className={`${styles.header} btn-element-color`}
        style={{ backgroundColor: bgColor, color: textColor, cursor: 'grab' }}
        data-tour="config-card-header"
        {...(showOrder ? sortableListeners : {})}
      >
        <div className={styles.headerLeft}>
          {showOrder && <DragHandle orderNumber={orderNumber} />}
          <h3 className={styles.title}>{shift.title}</h3>
        </div>
        {shiftIsShift && !shift.archives && (
          <button
            type="button"
            className={`${styles.starBtn} no-dark-btn`}
            data-tour="config-card-star"
            onClick={handleStarClick}
            aria-label={
              shift.isOperational ? 'משמרת ' : 'לא משמרת '
            }
          >
            <Tooltip
              title={shift.isOperational ? 'משמרת ' : 'לא משמרת '}
            >
              {shift.isOperational ? (
                <StarFilled className={styles.starIcon} />
              ) : (
                <StarOutlined className={styles.starIcon} />
              )}
            </Tooltip>
          </button>
        )}
      </div>

      <div className={styles.body} data-tour="config-card-body">
        <div className={`${styles.info} btn-element-color`}>
          {!shift.archives && <ClockCircleOutlined />}
          <span className={styles.time}>
            {!shift.isFullDay && shift.startTime}{' '}
            {!shift.isFullDay && `– ${shift.endTime}`}
          </span>
          {shift.isFullDay && (
            <span className={`${styles.time} `}>יום מלא</span>
          )}          {shift.staffing > 0 && (<span className={styles.staffingBadge} data-tour="config-card-staffing">👥 {shift.staffing}</span>)}
        </div>
        {showDays && (
          <div className={`${styles.info} btn-element-color`}>
            {!shift.archives && <CalendarOutlined />}
            <DayCheckboxConfig
              days={(shift.daysOfWeek as string[]) ?? []}
              onDayChange={() => { }}
              backgroundColor={bgColor}
            />
          </div>
        )}
        <div className={`${styles.notes} btn-element-color`} data-tour="config-card-notes">          {shift.notes?.trim() ? (
          <span>{shift.notes}</span>
        ) : (
          <span style={{ color: '#7a75757a' }}>אין הערות...</span>
        )}
        </div>
        {shiftIsShift && shift.isDepartment && shift.team?.length > 0 && (
          <div className={styles.info}>
            <span className={styles.teams}>
              {shift.team.slice(0, 3).map((t, i) => (
                <span key={i} className={styles.teamBadge}>
                  {typeof t === 'string' ? t : (t as Team).name}
                </span>
              ))}
              {shift.team.length > 3 && (
                <Tooltip
                  title={shift.team
                    .slice(3)
                    .map((t) => (typeof t === 'string' ? t : (t as Team).name))
                    .join(', ')}
                >
                  <span className={styles.teamBadge}>
                    +{shift.team.length - 3}
                  </span>
                </Tooltip>
              )}
            </span>
          </div>
        )}
      </div>

      <div className={styles.footer} data-tour="config-card-footer">
        <div className={styles.footerLeft}>
          {canEdit &&
            shiftIsShift &&
            !shift.nonRecurring &&
            !shift.archives && (
              <Tooltip title="משימות קבועות">
                <Button
                  onClick={() => setModalStaticTasks(true)}
                  className={`${styles.btn} btn-element-color`}
                  data-tour="config-card-static-tasks"
                  style={{ backgroundColor: elementColor, color: textColor }}
                >
                  <FrameIcon style={{ fill: 'currentColor', width: 13, height: 13 }} />
                </Button>
              </Tooltip>
            )}
          {showScaleValue && (
            <div style={{ position: 'relative' }} data-tour="config-card-scale">
              <Tooltip title="ניקוד לחישוב סטטיסטי">
                <Button
                  className={`${styles.btn} btn-element-color`}
                  onMouseDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSliderPopoverVisible((prev) => !prev);
                  }}
                  style={{ backgroundColor: elementColor }}
                >
                  <SliderIcon style={{ fill: 'currentColor', width: 13, height: 13 }} />
                </Button>
              </Tooltip>
              <ScaleValue
                value={shift.scaleValue}
                onChange={handleSliderChange}
                color={bgColor}
                textColor={textColor}
                isOpen={sliderPopoverVisible}
                onClose={() => setSliderPopoverVisible(false)}
              />
            </div>
          )}
        </div>

        <div className={styles.footerRight}>
          {canEdit && (
            <Tooltip title="ערוך">
              <Button
                onClick={onEdit}
                className={`${styles.btn} btn-element-color`}
                data-tour="config-card-edit"
                style={{ backgroundColor: elementColor }}
              >
                <EditOutlined />
              </Button>
            </Tooltip>
          )}
          {canDelete && (
            <Popconfirm
              title="?האם אתה בטוח שאתה רוצה למחוק את השורה"
              onConfirm={() => onDelete(shift._id?.toString())}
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
              <Tooltip title="מחק">
                <Button
                  className={`${styles.btn} btn-element-color`}
                  style={{ backgroundColor: elementColor }}
                >
                  <DeleteOutlined />
                </Button>
              </Tooltip>
            </Popconfirm>
          )}
          {canArchive && !shift.archives && (
            <Tooltip title="העבר לארכיון">
              <Button
                onClick={onArchive}
                className={`${styles.btn} btn-element-color`}
                data-tour="config-card-archive"
                style={{ backgroundColor: elementColor }}
              >
                <InboxOutlined />
              </Button>
            </Tooltip>
          )}
          {canArchive && shift.archives && (
            <Tooltip title="הוצא מהארכיון">
              <Button
                onClick={onRestore}
                data-darkreader-exclude
                className={`${styles.btn} btn-element-color`}
                style={{ backgroundColor: bgColor, color: textColor }}
              >
                <img src={ReloadArchive} />
              </Button>
            </Tooltip>
          )}
          {shift.blocked && onColorChange && onColorSave && (
            <Tooltip title="שנה צבע">
              <Button
                className={`${styles.btn} btn-element-color`}
                style={{ backgroundColor: elementColor }}
              >
                <ColorConfig
                  value={localShift?.color ?? '#26bfbf'}
                  onChange={handleColorChange}
                  blocked={true}
                  onSave={handleColorSave}
                />
              </Button>
            </Tooltip>
          )}
        </div>
      </div>

      <Modal
        open={modalStaticTasks}
        onCancel={() => setModalStaticTasks(false)}
        footer={null}
        width="35vw"
        wrapClassName="task"
        styles={{
          body: {
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
          },
        }}
        className="task"
        style={{ direction: 'rtl', padding: '0 !important' }}
      >
        <StaticTasksModal
          visible={modalStaticTasks}
          shift={shift}
          setModalStaticTasks={setModalStaticTasks}
        />
      </Modal>
    </div>
  );
};

export default ShiftCardView;