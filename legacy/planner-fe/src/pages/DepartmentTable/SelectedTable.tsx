import React, { useEffect, useState } from 'react';
import { Select, ConfigProvider } from 'antd';
import styles from './SelectedTable.module.css';
import TeamIcon from '../../media/home/right/perm_contact_calendar.svg';
import {
  IInterTeamTable,
  IInterTeamTablePopulate,
  Team,
} from '../../utils/types';
import { observer } from 'mobx-react';
import { useAppState } from '../../state/appState';

const { Option } = Select;

interface Props {
  interTeamTables: IInterTeamTablePopulate[];
  setInterTeamTablesDisplay: any;
  interTeamTablesDisplay: any;
}

const SelectedTable: React.FC<Props> = observer((props: Props) => {
  const [titleToDisplay, setTitletoDisplay] = useState('');

  useEffect(() => {
    setTitletoDisplay(
      props.interTeamTablesDisplay?.name || props.interTeamTables[0]?.name,
    );
  }, []);
  const handleChange = (tableId: any) => {
    const selectedTable = props.interTeamTables.find((i) => i._id === tableId);
    if (selectedTable) {
      props.setInterTeamTablesDisplay(selectedTable);
      setTitletoDisplay(selectedTable?.name);
    }
  };
  return (
    <div className={styles.selectContainer}>
      <ConfigProvider
        theme={{
          components: {
            Select: {
              optionSelectedFontWeight: 'bold',
              fontWeightStrong: 1000,
            },
          },
          token: {
            fontSize: 30,
          },
        }}
      >
        <Select
          value={titleToDisplay || props.interTeamTables[0]?.name}
          dropdownStyle={{ width: '15vw' }}
          style={{
            border: 'none',
            minWidth: '10vw',
            textAlign: 'center',
          }}
          onChange={(table) => handleChange(table)}
          variant="borderless"
          direction="rtl"
          optionLabelProp="label"
        >
          {props.interTeamTables?.map((interTeamTable) => (
            <Option value={interTeamTable._id}>{interTeamTable.name}</Option>
          ))}
        </Select>
      </ConfigProvider>
    </div>
  );
});
export default SelectedTable;
