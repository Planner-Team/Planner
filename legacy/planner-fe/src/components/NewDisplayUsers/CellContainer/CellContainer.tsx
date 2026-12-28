import React, { useCallback, useEffect, useRef, useState } from 'react';
import styles from '../newDisplayUsers.module.css';
import {
  AndroidOutlined,
  BellOutlined,
  CloseOutlined,
  FallOutlined,
  RiseOutlined,
  StopOutlined,
} from '@ant-design/icons';
import {
  AutoComplete,
  Button,
  Input,
  InputRef,
  notification,
  Tooltip,
} from 'antd';
import starIcon from '../../../utils/star_filled.svg';
import { PopulateSlot, PopulateUser } from '../../../utils/types';
import { DefaultOptionType } from 'antd/es/select';
import { observer } from 'mobx-react';
import { useAppState } from '../../../state/appState';
import { optimizeString } from '../NewDisplayUsers';
import { getTextColor } from '../../../utils/getTextColor';
import { LazyTooltip } from '../../common/LazyTooltip';

type CellContainerProps = {
  user: PopulateUser;
  fromShibutz: boolean | undefined;
  date: Date;
  dateIndex: number;
  autoCompleteRefs: React.MutableRefObject<
    Record<string, { input: HTMLInputElement | null } | null>
  >;
  relevantSlots: any[];
  handleSelectEvent: ((slot: PopulateSlot) => void) | undefined;
  autoCompleteKey: string;
  focusedCell: {
    userId: string;
    dateIndex: number;
  } | null;
  setFocusedCell: React.Dispatch<
    React.SetStateAction<{
      userId: string;
      dateIndex: number;
    } | null>
  >;
  teamId: string | null;
  taskAssign?: boolean;
};

const Cell = observer((props: CellContainerProps) => {
  const appState = useAppState();
  const [autoCompleteValues, setAutoCompleteValues] = useState<
    Record<string, string>
  >({});

  const [options, setOptions] = useState<any[] | undefined>(undefined);

  const [editorActive, setEditorActive] = useState(false);
  const focusEditorOnMount = useRef(false);
  const hoveredRef = useRef(false);

  const wrapperRef = useRef<HTMLDivElement>(null);

  const deactivteIfIdle = () => {
    const input = props.autoCompleteRefs[props.autoCompleteKey]?.input;
    const focused = !!wrapperRef.current?.contains(document.activeElement);
    const hasText = !!autoCompleteValues[props.autoCompleteKey];
    if (!hoveredRef.current && !focused && !hasText) setEditorActive(false);
  };

  const deactivteIfIdleRef = useRef(deactivteIfIdle);
  deactivteIfIdleRef.current = deactivteIfIdle;

  const editorFocused = useRef(false);

  useEffect(() => {
    if (editorActive && focusEditorOnMount.current) {
      focusEditorOnMount.current = false;
      props.autoCompleteRefs.current[props.autoCompleteKey]?.input?.focus();
    }
  }, [editorActive]);

  useEffect(() => {
    if (!editorActive) return;
    const onPointerMove = (e: PointerEvent) => {
      const target = e.target as Element;
      const inside =
        !!wrapperRef.current?.contains(target) ||
        !!target.closest?.(`.${styles['autoComplete-shibutz-popup']}`);
      hoveredRef.current = inside;
      if (!inside) deactivteIfIdleRef.current();
    };
    document.addEventListener('pointermove', onPointerMove);
    return () => document.removeEventListener('pointermove', onPointerMove);
  }, [editorActive]);

  const isFocused =
    props.focusedCell?.userId === props.user?._id &&
    props.focusedCell?.dateIndex === props.dateIndex;

  const sortShifts = useCallback((slots: any) => {
    const priorityMap = new Map<string, number>([
      ['shift-true', 1], // shift && isOperational
      ['shift-false', 2], // shift && !isOperational
      ['chore', 3], // chore
      ['absence', 4], // absence
    ]);

    return [...slots].sort((a, b) => {
      const getKey = (shift: any) => {
        if (shift.type === 'shift') {
          return `${shift.type}-${shift.isOperational}`;
        }
        return shift.type;
      };

      const priorityA = a?.shift
        ? priorityMap.get(getKey(a.shift))
        : priorityMap.get(getKey(a));
      const priorityB = b?.shift
        ? priorityMap.get(getKey(b.shift))
        : priorityMap.get(getKey(b));

      return priorityA! - priorityB!;
    });
  }, []);

  const callbackHook = (u: PopulateUser, d: Date) => {
    const compitableSlots = props.taskAssign
      ? appState.activeTeamShiftsAllTypes?.filter((s) => s?.type === 'chore')
      : appState.activeTeamShiftsAllTypes;
    return sortShifts(compitableSlots)
      ?.filter((s) => !s.archives)
      ?.map((s) => {
        const condition: boolean =
          props?.relevantSlots?.filter(
            (slot) =>
              slot.shift?.title === s.title &&
              slot.shift?.startTime === s.startTime &&
              slot.shift?.endTime === s.endTime,
          )?.length > 0;
        return {
          key: JSON.stringify(s),
          value: `${s?.title} - ${s?.startTime} - ${s?.endTime}`,

          label: React.createElement('div', {
            key: JSON.stringify(s),
            style: {
              display: 'flex',
              justifyContent: 'space-between',
              width: '100%',
              height: '100%',
            },
            className: condition
              ? styles['disableOption']
              : styles['enableOption'],
            children: [
              React.createElement(
                'div',
                {},
                optimizeString(
                  `${s.title} - ${s.endTime} - ${s.startTime}`,
                  20,
                ),
              ),
            ],
          }),
        };
      });
  };

  const onSelect = async (
    v: any,
    option: any,
    u: PopulateUser,
    d: Date,
    dateIndex: number,
  ) => {
    const shift = JSON.parse(option.key);

    const condition: boolean =
      props?.relevantSlots?.filter((slot) => {
        return (
          slot.shift?.title === shift.title &&
          slot.shift?.startTime === shift.startTime &&
          slot.shift?.endTime === shift.endTime
        );
      })?.length > 0;
    const autoCompleteKey = `${u?._id}-${appState.dateRange[dateIndex].getTime()}`;
    const ref = props.autoCompleteRefs.current[autoCompleteKey]?.input;
    if (ref) {
      ref.blur();
    }
    if (condition) {
      notification.error({
        key: `key-${Date.now()}`,
        message: 'שגיאה!',
        description: 'משמרת זו כבר משובצת לעובד זה',
        style: { direction: 'rtl' },
      });
      const key = `${u?._id}-${d.getTime()}`;
      setAutoCompleteValues((prev) => ({ ...prev, [key]: '' }));
      return;
    } else {
      const conditionToCheck = (
        type: 'chore' | 'absence' | 'shift',
      ): { condition: boolean; title: string } => {
        const array = props.relevantSlots.filter(
          (slot) => slot?.shift?.type === type,
        );
        return {
          condition: array.length > 0,
          title: array.length > 0 ? array[0]?.shift?.title : '',
        };
      };
      const userInAbsenceFinded = conditionToCheck('absence');
      let isUserInChore: any;
      if (!userInAbsenceFinded?.condition) {
        isUserInChore = conditionToCheck('chore');
      }
      let isUserInShift: any;
      if (!isUserInChore?.condition) {
        isUserInShift = conditionToCheck('shift');
      }

      const savedSlot = await appState.shabetzSlot({
        date: d.toISOString(),
        shift: shift,
        users: [u?._id],
      });
      if (
        savedSlot &&
        userInAbsenceFinded?.condition &&
        shift?.type === 'shift'
      ) {
        notification.warning({
          key: `key-${Date.now()}`,
          message: 'המשמרת שובצה בהצלחה',
          description: `שים לב, המשתמש ב${userInAbsenceFinded?.title} `,
          style: { direction: 'rtl' },
        });
        const key = `${u?._id}-${d.getTime()}`;
        setAutoCompleteValues((prev) => ({ ...prev, [key]: '' }));
        return;
      } else if (
        savedSlot &&
        isUserInChore?.condition &&
        shift?.type === 'shift'
      ) {
        notification.warning({
          key: `key-${Date.now()}`,
          message: 'המשמרת שובצה בהצלחה',
          description: `שים לב, המשתמש ב${isUserInChore?.title} `,
          style: { direction: 'rtl' },
        });
        const key = `${u?._id}-${d.getTime()}`;
        setAutoCompleteValues((prev) => ({ ...prev, [key]: '' }));
        return;
      } else if (
        savedSlot &&
        isUserInShift?.condition &&
        shift?.type === 'shift'
      ) {
        notification.warning({
          key: `key-${Date.now()}`,
          message: 'המשמרת שובצה בהצלחה',
          description: `שים לב, המשתמש ב${isUserInShift?.title} `,
          style: { direction: 'rtl' },
        });
        const key = `${u?._id}-${d.getTime()}`;
        setAutoCompleteValues((prev) => ({ ...prev, [key]: '' }));
        return;
      } else if (savedSlot) {
        notification.success({
          key: `key-${Date.now()}`,
          message: 'מעולה!',
          description: 'המשמרת שובצה בהצלחה',
          style: { direction: 'rtl' },
        });
        const key = `${u?._id}-${d.getTime()}`;
        setAutoCompleteValues((prev) => ({ ...prev, [key]: '' }));
        return;
      } else {
        // Rejected (e.g. backend onCall guard, server error) — show why
        notification.error({
          key: `key-${Date.now()}`,
          message: 'שגיאה!',
          description: 'לא ניתן לשבץ את המשתמש בתאריך זה',
          style: { direction: 'rtl' },
        });
        const key = `${u?._id}-${d.getTime()}`;
        setAutoCompleteValues((prev) => ({ ...prev, [key]: '' }));
      }
    }
  };

  const optionsForUser: (u: PopulateUser, d: Date) => DefaultOptionType[] = (
    u,
    d,
  ) => {
    const shifts = callbackHook(u, d);

    return shifts;
  };

  const HandleXBtnClick = async (
    e: React.MouseEvent<HTMLElement, MouseEvent>,
    slot: PopulateSlot,
    user: PopulateUser,
  ) => {
    e.stopPropagation();
    if (slot?._id) {
      await appState.removeUserFromSlotTask(user?._id.toString(), [
        slot?._id.toString(),
      ]);
      await appState.removeUserFromSlot(
        user?._id.toString(),
        slot?._id.toString(),
        props.relevantSlots,
        true,
      );
    }
  };

  const userDates = props.user.activeDates.find(
    (ad) => ad.team === props.teamId,
  )?.date;
  const milCondition = userDates?.some(
    (d) => new Date(d).getDate() === props.date.getDate(),
  );

  return props.user.isonCall && !milCondition ? (
    <div className={styles['not_active_cell_container']}>
      <div className={styles['not_active_text']}>
        <StopOutlined style={{ color: '#dd5959ff', fontSize: '2.5rem' }} />
        <p style={{ color: '#dd5959ff' }}>לא פעיל</p>
      </div>
    </div>
  ) : (
    <div
      id={props.user?._id}
      className={styles['cell-container']}
      data-tour={props.fromShibutz ? 'users-cell' : undefined}
      tabIndex={isFocused ? 0 : -1}
      onFocus={() =>
        props.setFocusedCell({
          userId: props.user?._id,
          dateIndex: props.dateIndex,
        })
      }
      style={{
        pointerEvents: props.user.isonCall && !milCondition ? 'none' : 'all',
      }}
    >
      {props.fromShibutz && (
        <div
          ref={wrapperRef}
          className={styles['wrapper-autoComplete-shibutz']}
          onMouseEnter={() => {
            hoveredRef.current = true;
            setEditorActive(true);
          }}
          onMouseLeave={() => {
            hoveredRef.current = false;
            deactivteIfIdle();
          }}
        >
          <div
            onMouseLeave={() => {
              // Revert to the plain placeholder unless the editor is focused —
              // otherwise the search input (and its icon) lingers after hover
              if (!editorFocused.current) {
                deactivteIfIdle();
              }
            }}
          >
            {editorActive ? (
              <AutoComplete
                options={options}
                onSelect={(value, option) =>
                  onSelect(
                    value,
                    option,
                    props.user,
                    props.date,
                    props.dateIndex,
                  )
                }
                onChange={(value) => {
                  setAutoCompleteValues((prev) => ({
                    ...prev,
                    [props.autoCompleteKey]: value,
                  }));
                  setOptions(
                    optionsForUser(props.user, props.date).filter((s) => {
                      if (typeof s?.value === 'string') {
                        return s?.value?.toLocaleLowerCase().includes(value);
                      }
                      return false;
                    }),
                  );
                }}
                value={autoCompleteValues[props.autoCompleteKey] || ''}
                style={{ width: 200 }}
                dropdownStyle={{ direction: 'rtl' }}
                className={styles['autoComplete-shibutz']}
                popupClassName={styles['autoComplete-shibutz-popup']}
                onBlur={deactivteIfIdle}
                onFocus={() => {
                  setOptions(optionsForUser(props.user, props.date));
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    const autoCompleteKey = `${props.user?._id}-${appState.dateRange[props.dateIndex].getTime()}`;
                    const ref =
                      props.autoCompleteRefs.current[autoCompleteKey]?.input;
                    if (ref) {
                      ref.blur();
                    }
                  }
                }}
              >
                <Input.Search
                  size="small"
                  allowClear
                  ref={(el) => {
                    props.autoCompleteRefs.current[props.autoCompleteKey] = el;
                  }}
                  onFocus={() => {
                    editorFocused.current = true;
                  }}
                  onBlur={() => {
                    editorFocused.current = false;
                  }}
                />
              </AutoComplete>
            ) : (
              <input
                className={styles['autoComplete-placeholder']}
                data-tour={
                  props.fromShibutz ? 'users-cell-input' : undefined
                }
                ref={(el) => {
                  props.autoCompleteRefs.current[props.autoCompleteKey] =
                    el && { input: el };
                }}
                onFocus={() => {
                  focusEditorOnMount.current = true;
                  setEditorActive(true);
                }}
                onBlur={() => {
                  focusEditorOnMount.current = false;
                }}
              />
            )}
          </div>
        </div>
      )}

      <div className={styles['slots-stack']}>
        {props.relevantSlots &&
          props.relevantSlots.length > 0 &&
          sortShifts(props.relevantSlots)
            ?.filter((s) => !s.archives)
            ?.map((slot) => {
              if (
                slot.users
                  ?.map((user) => user?._id)
                  .includes(props.user?._id) &&
                new Date(slot.date)?.getDate() === props.date.getDate()
              ) {
                return (
                  <LazyTooltip
                    title={
                      slot.shift?.title +
                      ((slot.shift?.type === 'shift' &&
                        appState.currentTeam?.isVisibleValue) ||
                      (appState.userInfo?.role !== 'readonly' &&
                        slot.shift?.type === 'shift')
                        ? `  (${slot.shift?.scaleValue})`
                        : '')
                    }
                  >
                    <div
                      className={
                        slot.shift?.type === 'absence' &&
                        slot.shift?.title.includes('זמן')
                          ? styles['homeTime']
                          : styles['shiftAndIconDiv']
                      }
                      onClick={() =>
                        props.handleSelectEvent && props.handleSelectEvent(slot)
                      }
                    >
                      <div
                        data-tour={
                          props.fromShibutz ? 'users-cell-slot' : undefined
                        }
                        className={styles['slotBox']}
                        style={{
                          width:
                            slot.shift?.type === 'absence' &&
                            slot.shift?.title.includes('זמן')
                              ? '9vw'
                              : '',
                          backgroundColor:
                            slot?.shift.color !== ''
                              ? slot?.shift.color
                              : 'rgba(128, 196, 223, 0.5)',
                          color: getTextColor(slot.shift?.color),
                        }}
                      >
                        <p
                          style={{ whiteSpace: 'nowrap' }}
                          className={styles['shiftNameClass']}
                        >
                          {slot.shift?.title.length >
                          ((!props.fromShibutz ||
                            slot?.shift?.type !== 'shift') &&
                          slot.shift?.startTime
                            ? 8
                            : 15)
                            ? slot.shift?.title.substring(0, 8) + '...'
                            : slot.shift?.title}
                        </p>

                        <div>
                          <p
                            style={{
                              whiteSpace: 'nowrap',
                              paddingRight: props.fromShibutz ? '0vw' : '0.3vw',
                              paddingTop: props.fromShibutz ? '0vh' : '1.3vh',
                            }}
                            className={styles['timeClass']}
                          >
                            {(!props.fromShibutz ||
                              slot?.shift?.type !== 'shift') &&
                              slot.shift?.startTime}{' '}
                            {(!props.fromShibutz ||
                              slot?.shift?.type !== 'shift') &&
                              ' - '}{' '}
                            {(!props.fromShibutz ||
                              slot?.shift?.type !== 'shift') &&
                              slot.shift?.endTime}
                            {props.fromShibutz && (
                              <LazyTooltip color="gray" title="הסרה מהשיבוץ">
                                <Button
                                  size="small"
                                  style={{
                                    background: 'transparent',
                                    outline: 'none',
                                    border: 'none',
                                    padding: 0,
                                    marginLeft: '-6px',
                                  }}
                                  onFocus={(e) => e.stopPropagation()}
                                  onClick={(e) =>
                                    HandleXBtnClick(e, slot, props.user)
                                  }
                                >
                                  <CloseOutlined
                                    style={{
                                      fontSize: '.7rem',
                                      display: 'flex',
                                    }}
                                  />
                                </Button>
                              </LazyTooltip>
                            )}
                          </p>
                        </div>
                      </div>
                    </div>
                  </LazyTooltip>
                );
              }
            })
            ?.filter((item) => item !== undefined)}
      </div>
    </div>
  );
});

const areEqual = (
  prev: Readonly<CellContainerProps>,
  next: Readonly<CellContainerProps>,
) => {
  return (
    prev.relevantSlots.length === next.relevantSlots.length &&
    prev.teamId === next.teamId
  );
};

export const CellContainer = React.memo(Cell, areEqual);
