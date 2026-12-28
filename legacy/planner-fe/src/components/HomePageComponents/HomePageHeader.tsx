import { useAppState } from '../../state/appState';
import { User } from '../../utils/types';
import styles from './HomePageHeader.module.css';
import 'bootstrap-icons/font/bootstrap-icons.css';
type HomePageHeaderProps = {
  onDateRangeChange?: (range: 'day' | 'week' | 'month') => void;
  onDisplayConfigChange?: (value: string) => void;
};

export const HomePageHeader = ({
  onDateRangeChange,
  onDisplayConfigChange,
}: HomePageHeaderProps) => {
  const appState = useAppState();

  const displayOptions = [
    { value: 'calendar', label: 'קלנדר', icon: 'bi-calendar' },
    { value: 'horizon', label: 'לפי יום', icon: 'bi-grid' },
    { value: 'byUser', label: 'לפי עובד', icon: 'bi-table' },
  ];

  const dateRangeOptions = [
    { value: 'day', label: 'יום' },
    { value: 'week', label: 'שבוע' },
    { value: 'month', label: 'חודש' },
  ];

  const isReadonly = appState.userInfo?.role === 'readonly';

  const handleDisplayConfigChange = (value: string) => {
    onDisplayConfigChange?.(value); // lets TeamPlan close any selected shift
    // Only calendar supports day/week/month.
    // Horizon and byUser are always week-workd.
    if (value !== 'calendar') {
      appState.setDisplayType('week');
    }
    appState.setDisplayConfig(value);
  };

  const handleDateRangeChange = (range: 'day' | 'week' | 'month') => {
    onDateRangeChange?.(range); // lets TeamPlan close the modal
    if (appState.displayConfig !== 'calendar') {
      appState.setDisplayConfig('calendar');
    }
    appState.setDisplayType(range);
  };

  return (
    <div className={styles.container}>
      {isReadonly && (
        <button
          data-tour="my-shifts-filter"
          className={`${styles.button} ${
            appState.filteredUsers.length === 1 &&
            appState.filteredUsers[0]._id === appState.userInfo?._id
              ? styles.selected
              : ''
          }`}
          onClick={() => {
            if (
              appState.filteredUsers.length === 1 &&
              appState.filteredUsers[0]._id === appState.userInfo?._id
            ) {
              appState.filteredUsers = [];
            } else if (appState.userInfo) {
              appState.filteredUsers = [appState.userInfo as unknown as User];
            }
          }}
        >
          <i className="bi bi-person-badge"></i>
          רק המשמרות שלי
        </button>
      )}
      <br />
      <div className={styles.toggleGroup} data-tour="home-view-toggle">
        <span>תצוגה:</span>
        {displayOptions.map((option) => (
          <button
            key={option.value}
            data-tour-config-option={option.value}
            className={`${styles.button} ${
              appState.displayConfig === option.value ? styles.selected : ''
            }`}
            onClick={() => handleDisplayConfigChange(option.value)}
            title={option.label}
          >
            <i className={`bi ${option.icon}`}></i>
            <span className={styles.buttonLabel}>{option.label}</span>
          </button>
        ))}
      </div>

      <br />
      <div className={styles.toggleGroup} data-tour="home-range-toggle">
        <span>טווח:</span>
        {dateRangeOptions.map((option) => (
          <button
            key={option.value}
            data-tour-range-option={option.value}
            className={`${styles.button} ${
              appState.displayType === option.value ? styles.selected : ''
            }`}
            onClick={() => handleDateRangeChange(option.value as 'day' | 'week' | 'month')}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
};