import { Checkbox } from 'antd';
import { useEffect, useState } from 'react';
import styles from './OperationalCheckbox.module.css';
import { observer } from 'mobx-react';
import { useAppState } from '../../../state/appState';
import { endOfDay, startOfDay } from 'date-fns';

const OperationalCheckbox = observer(() => {
  const appState = useAppState();

  const [selectedSlots, setSelectedSlots] = useState<
    ('operational' | 'not-operational')[]
  >(['operational']);

  // const switchFunction = () => {
  //   const filteredSlots = appState.globalAllSlots?.filter((slot) =>
  //     appState?.selectedTeams?.includes(slot?.shift?.team[0]?.name),
  //   );
  //   if (selectedSlots.length === 1 && selectedSlots[0] === 'operational') {
  //     appState.updateAllSlots(
  //       filteredSlots?.filter((slot) => slot?.shift?.isOperational),
  //     );
  //   } else if (
  //     selectedSlots.length === 1 &&
  //     selectedSlots[0] === 'not-operational'
  //   ) {
  //     appState.updateAllSlots(
  //       filteredSlots?.filter((slot) => !slot?.shift?.isOperational),
  //     );
  //   } else {
  //     appState.updateAllSlots(selectedSlots.length === 0 ? [] : filteredSlots);
  //   }
  // };

  useEffect(() => {
    appState
      .fetchActiveTeamSlots(true, {
        startDate: startOfDay(appState.selectedDate),
        endDate: endOfDay(appState.selectedDate),
        teamIds: appState?.userInfo?.teamViewPermissions,
      })
      // .then(() => {
      //   switchFunction();
      // });
  }, [appState.selectedDate]);

  useEffect(() => {
    // switchFunction();
    appState.updateIsOperational(selectedSlots);
  }, [selectedSlots]);

  const handleClick = (from: 'operational' | 'not-operational') => {
    if (from === 'operational' && selectedSlots?.includes('operational')) {
      setSelectedSlots((prev) => prev.filter((kind) => kind !== 'operational'));
    } else if (
      from === 'operational' &&
      !selectedSlots?.includes('operational')
    ) {
      setSelectedSlots((prev) => [...prev, 'operational']);
    } else if (
      from === 'not-operational' &&
      selectedSlots?.includes('not-operational')
    ) {
      setSelectedSlots((prev) =>
        prev.filter((kind) => kind !== 'not-operational'),
      );
    } else if (
      from === 'not-operational' &&
      !selectedSlots?.includes('not-operational')
    ) {
      setSelectedSlots((prev) => [...prev, 'not-operational']);
    }
  };

  return (
    <div className={styles['wrap']} data-tour="operational-filters">
      <div className={styles['check']}>
        <h4 style={{ margin: 0 }}>משמרות </h4>
        <Checkbox
          checked={selectedSlots.includes('operational')}
          onClick={() => handleClick('operational')}
          style={{ zoom: 1.5, fontSize: '10px' }}
        />
      </div>
      <div className={styles['check']}>
        <h4 style={{ margin: 0 }}>משמרות רגילות</h4>
        <Checkbox
          checked={selectedSlots.includes('not-operational')}
          onClick={() => handleClick('not-operational')}
          style={{ zoom: 1.5, fontSize: '10px' }}
        />
      </div>
    </div>
  );
});

export default OperationalCheckbox;
