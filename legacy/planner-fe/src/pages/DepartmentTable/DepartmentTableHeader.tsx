import { ArrowLeftOutlined, ArrowRightOutlined } from '@ant-design/icons';
import { Header } from 'antd/es/layout/layout';
import { addWeeks, eachDayOfInterval, endOfWeek, startOfWeek } from 'date-fns';
import { useAppState } from '../../state/appState';
import SelectedTable from './SelectedTable';
import styles from './DepartmentTable.module.css';
import { IInterTeamTable, IInterTeamTablePopulate } from '../../utils/types';
import { observer } from 'mobx-react';

interface Props {
  interTeamTables: IInterTeamTablePopulate[];
  setInterTeamTablesDisplay: React.Dispatch<
    React.SetStateAction<IInterTeamTablePopulate>
  >;
  interTeamTablesDisplay: IInterTeamTable;
}

const DepartmentTableHeader = observer(
  ({
    interTeamTables,
    setInterTeamTablesDisplay,
    interTeamTablesDisplay,
  }: Props) => {
    const appState = useAppState();

    const updateDateRange = (weekAhead: boolean) => {
      const newDate = new Date(appState.selectedDate);
      newDate.setDate(
        weekAhead ? newDate.getDate() + 14 : newDate.getDate() - 14,
      );
      appState.setSelectedDate(
        eachDayOfInterval({
          start: startOfWeek(newDate),
          end: endOfWeek(addWeeks(newDate, 1)),
        }),
      );
    };
    return (
      <>
        <Header
          className={styles['headerContainer']}
          style={{ background: 'none' }}
        >
          <div>
            <div className={styles['titleContainer']}>
              <ArrowRightOutlined
                style={{ marginLeft: 20, fontSize: 30, cursor: 'pointer' }}
                onClick={() => updateDateRange(false)}
              />
              <span className={styles['title']}>
                {new Date(
                  startOfWeek(appState.selectedDate),
                ).toLocaleDateString('en-GB', {
                  day: '2-digit',
                  month: '2-digit',
                })}{' '}
                -{' '}
                {new Date(
                  endOfWeek(addWeeks(appState.selectedDate, 1)),
                ).toLocaleDateString('en-GB', {
                  day: '2-digit',
                  month: '2-digit',
                })}
              </span>
              <ArrowLeftOutlined
                style={{ marginRight: 20, fontSize: 30, cursor: 'pointer' }}
                onClick={() => updateDateRange(true)}
              />
            </div>
          </div>
          <div>
            <SelectedTable
              interTeamTables={interTeamTables}
              setInterTeamTablesDisplay={setInterTeamTablesDisplay}
              interTeamTablesDisplay={interTeamTablesDisplay}
            />
          </div>
        </Header>
      </>
    );
  },
);

export default DepartmentTableHeader;
