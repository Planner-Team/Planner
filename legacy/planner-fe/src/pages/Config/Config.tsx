import { useEffect, useMemo, useState } from 'react';
import { FloatButton, ConfigProvider } from 'antd';
import { InboxOutlined, PlusOutlined } from '@ant-design/icons';
import ShiftsContainerConfig, {
  ShiftSubType,
} from './ShiftsContainerConfig/ShiftsContainerConfig';
import Styles from './config.module.css';
import { observer } from 'mobx-react';
import { useAppState } from '../../state/appState';
import React from 'react';
import SelectTeam from '../../components/LeftSideBar/SelectTeam/SelectTeam';
import {
  TOUR_CONFIG_ADD_EVENT,
  TOUR_PREPARE_EVENT,
} from '../../components/Tour/tourDefinitions';
import { Shift } from '../../utils/types';
import 'bootstrap-icons/font/bootstrap-icons.css';

const ShiftsContainerConfigMemo = React.memo(ShiftsContainerConfig);

const Config = observer(() => {
  const appState = useAppState();
  const [current, setCurrent] = useState('shifts');
  const [activeShiftTypeTab, setActiveShiftTypeTab] =
    useState<ShiftSubType>('regular');
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [showArchive, setShowArchive] = useState(false);
  // True only while the tour's "add new shift" step is on screen: lights up
  // the + button and plays the simulated-click animation.
  const [tourAddStep, setTourAddStep] = useState(false);
  const showTourAdd = tourAddStep && isAddingNew;

  const handleClick = (key: string) => {
    setCurrent(key);
    setIsAddingNew(false);
  };

  // The guided tour expects the "shifts → regular" view: the step copy and
  // the card anatomy only match the shifts tab. Reset local UI when AppTour
  // announces a start so the tour never points at a tab that isn't rendered.
  useEffect(() => {
    const resetForTour = () => {
      setCurrent('shifts');
      setActiveShiftTypeTab('regular');
      setIsAddingNew(false);
      setShowArchive(false);
      setTourAddStep(false);
    };
    // Tour step "add new shift": open/close the inline edit card and pulse
    // the + button as if it were clicked when it opens.
    const handleTourAdd = (event: Event) => {
      const { adding, animate } = (
        event as CustomEvent<{ adding: boolean; animate: boolean }>
      ).detail;
      setIsAddingNew(adding);
      setTourAddStep(adding && animate);
    };
    window.addEventListener(TOUR_PREPARE_EVENT, resetForTour);
    window.addEventListener(TOUR_CONFIG_ADD_EVENT, handleTourAdd);
    return () => {
      window.removeEventListener(TOUR_PREPARE_EVENT, resetForTour);
      window.removeEventListener(TOUR_CONFIG_ADD_EVENT, handleTourAdd);
    };
  }, []);

  const tabs = [
    { key: 'shifts', label: 'משמרות' },
    { key: 'chores', label: 'מטלות' },
    { key: 'absences', label: 'חופשים' },
  ];

  const shiftTypeTabs = useMemo(() => {
    if (current !== 'shifts') return [];
    const shifts = appState.activeTeamShifts || [];
    const count = (predicate: (s: Shift) => boolean) =>
      shifts.filter((s) => !s.archives && predicate(s)).length;

    return [
      {
        key: 'regular' as const,
        label: 'קבועות',
        count: count((s) => !s.nonRecurring && !s.isDepartment),
      },
      {
        key: 'nonRecurring' as const,
        label: 'אופציונליות',
        count: count((s) => s.nonRecurring && !s.isDepartment),
      },
      {
        key: 'department' as const,
        label: 'מחלקות',
        count: count((s) => s.isDepartment),
      },
    ];
  }, [current, appState.activeTeamShifts]);

  const departmentShiftAllowed = !(
    activeShiftTypeTab === 'department' &&
    appState.userInfo?.role === 'teamLead'
  );

  const canShowActions = current !== 'shifts' || departmentShiftAllowed;

  const archivedCount = useMemo(() => {
    const items =
      current === 'shifts'
        ? appState.activeTeamShifts
        : current === 'chores'
        ? appState.activeTeamChores
        : appState.activeTeamAbsences;
    const isCurrentSubType = (s: Shift): boolean => {
      if (current !== 'shifts') return true;
      switch (activeShiftTypeTab) {
        case 'regular':
          return !s.nonRecurring && !s.isDepartment;
        case 'nonRecurring':
          return s.nonRecurring && !s.isDepartment;
        case 'department':
          return s.isDepartment;
      }
    };
    return (items || []).filter((s: Shift) => s.archives && isCurrentSubType(s))
      .length;
  }, [
    current,
    activeShiftTypeTab,
    appState.activeTeamShifts,
    appState.activeTeamChores,
    appState.activeTeamAbsences,
  ]);

  return (
    <div className={Styles.body} data-tour="config-page">
      <div className={Styles.row}>
        <div className={Styles.leftGroup}>
          <div className={Styles.group} data-tour="config-main-tabs">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                className={`${Styles.mainTab} ${current === tab.key ? Styles.selected : ''
                  }`}
                onClick={() => handleClick(tab.key)}
                aria-pressed={current === tab.key}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {current === 'shifts' && (
            <div className={Styles.group} data-tour="config-type-tabs">
              <span className={Styles.label}>סוג:</span>
              {shiftTypeTabs.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  className={`${Styles.button} ${activeShiftTypeTab === tab.key ? Styles.selected : ''
                    }`}
                  onClick={() => {
                    setActiveShiftTypeTab(tab.key);
                    setIsAddingNew(false);
                  }}
                >
                  <span>{tab.label}</span>
                  <span className={Styles.tabCount}>{tab.count}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <SelectTeam />
      </div>

      {/* FloatButton.Group drops unknown props (incl. data-tour), so the
          tour targets the stable planner-config-actions class instead. */}
      {canShowActions && (
        <FloatButton.Group
          shape="circle"
          className={`planner-config-actions ${showTourAdd ? 'planner-tour-click-group' : ''}`}
        >
          <FloatButton
            icon={<InboxOutlined />}
            tooltip="ארכיון"
            badge={{ count: archivedCount, overflowCount: 99 }}
            onClick={() => setShowArchive(true)}
            data-tour="config-archive-btn"
          />
          <ConfigProvider
            theme={{ token: { colorPrimary: '#26bfbf', colorTextLightSolid: '#ffffff' } }}
          >
            <FloatButton
              type="primary"
              icon={<PlusOutlined />}
              tooltip={current === 'shifts'
                ? `הוספת משמרת ${shiftTypeTabs.find((t) => t.key === activeShiftTypeTab)?.label ?? ''}`
                : null}
              onClick={() => setIsAddingNew(true)}
              className={showTourAdd ? 'planner-tour-click' : undefined}
              data-tour="config-new-btn"
            />
          </ConfigProvider>
        </FloatButton.Group>
      )}

      <div className={Styles.contentArea}>
        {current === 'shifts' && (
          <ShiftsContainerConfigMemo
            type="shift"
            shifts={appState.activeTeamShifts}
            activeShiftTypeTab={activeShiftTypeTab}
            onActiveShiftTypeTabChange={setActiveShiftTypeTab}
            isAddingNew={isAddingNew}
            onAddNew={() => setIsAddingNew(true)}
            onCancelNew={() => setIsAddingNew(false)}
            showArchive={showArchive}
            onOpenArchive={() => setShowArchive(true)}
            onCloseArchive={() => setShowArchive(false)}
          />
        )}
        {current === 'chores' && (
          <ShiftsContainerConfigMemo
            type="chore"
            shifts={appState.activeTeamChores}
            activeShiftTypeTab={activeShiftTypeTab}
            onActiveShiftTypeTabChange={setActiveShiftTypeTab}
            isAddingNew={isAddingNew}
            onAddNew={() => setIsAddingNew(true)}
            onCancelNew={() => setIsAddingNew(false)}
            showArchive={showArchive}
            onOpenArchive={() => setShowArchive(true)}
            onCloseArchive={() => setShowArchive(false)}
          />
        )}
        {current === 'absences' && (
          <ShiftsContainerConfigMemo
            type="absence"
            shifts={appState.activeTeamAbsences}
            activeShiftTypeTab={activeShiftTypeTab}
            onActiveShiftTypeTabChange={setActiveShiftTypeTab}
            isAddingNew={isAddingNew}
            onAddNew={() => setIsAddingNew(true)}
            onCancelNew={() => setIsAddingNew(false)}
            showArchive={showArchive}
            onOpenArchive={() => setShowArchive(true)}
            onCloseArchive={() => setShowArchive(false)}
          />
        )}
      </div>
    </div>
  );
});

export default Config;