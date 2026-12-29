import React from 'react';
import { Select } from 'antd';
import { useAppState } from '../../state/appState';
interface Option {
  value: string;
  label: string;
}

const SortByButton: React.FC<any> = ({ setDisplayType }) => {
  const appState = useAppState();
  const options: Option[] =
    appState.displayConfig !== 'calendar'
      ? [
          {
            value: 'day',
            label: 'יום',
          },
          {
            value: 'week',
            label: 'שבוע',
          },
          {
            value: 'month',
            label: 'חודש',
          },
        ]
      : [
          {
            value: 'day',
            label: 'יום',
          },
          {
            value: 'week',
            label: 'שבוע',
          },
          {
            value: 'week_2',
            label: 'שבוע רחב',
          },
          {
            value: 'month',
            label: 'חודש',
          },
        ];
  return (
    <Select
      defaultValue="week"
      direction="rtl"
      dropdownStyle={{ width: '5vw' }}
      style={{ minWidth: '4vw' }}
      onChange={(e) => {
        if (e === 'week_2') {
          const result = e.replace(/_\d+$/, '');
          [setDisplayType(result)];
          appState.bigCalendar = true;
        } else {
          [setDisplayType(e)];
          appState.bigCalendar = false;
        }
      }}
      options={options}
    />
  );
};

export default SortByButton;
