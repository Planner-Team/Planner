import { useEffect, useState, useRef } from 'react';
import { ConfigProvider, TreeSelect } from 'antd';
import styles from './ShiftsSelection.module.css';
import { observer } from 'mobx-react';
import { useAppState } from '../../../state/appState';
import he_IL from 'antd/lib/locale/he_IL';

const ShiftsSelection = observer(() => {
  const appState = useAppState();
  const containerRef = useRef<HTMLDivElement>(null);

  const allCategories = ['shift', 'chore', 'absence'];

  const [selectedKeys, setSelectedKeys] = useState<string[]>(
    appState.selectedShiftTypes?.length > 0
      ? [...appState.selectedShiftTypes]
      : allCategories,
  );

  const handleChange = (values: string[]) => {
    setSelectedKeys(values);
    appState.selectedShiftTypes = values;
  };

  useEffect(() => {
    if (!appState.selectedShiftTypes || appState.selectedShiftTypes.length === 0) {
      appState.selectedShiftTypes = allCategories;
    }
    setSelectedKeys(
      appState.selectedShiftTypes?.length > 0
        ? [...appState.selectedShiftTypes]
        : allCategories,
    );
  }, []);

  const categories = ['shift', 'chore', 'absence'];
  const treeData = categories.map((category) => ({
    title:
      category === 'shift'
        ? 'משמרות'
        : category === 'chore'
          ? 'מטלות'
          : 'חופשים',
    value: category,
    key: category,
    children: appState.activeTeamShiftsAllTypes
      .filter((doc) => doc.type === category && !doc.archives && doc.isActive)
      .map((doc) => {
        const label = doc.notes ? `${doc.title} - ${doc.notes}` : doc.title;
        return {
          title: label,
          // Must equal the backend slot-filter key
          // (slots.controllers.ts: `title` or `title + '-' + notes`)
          value: doc.notes ? `${doc.title}-${doc.notes}` : doc.title,
        };
      }),
  }));

  return (
    <ConfigProvider
      locale={he_IL}
      direction="rtl"
      theme={{
        token: {
          colorPrimary: '#26bfbf',
          fontSize: 14,
        },
      }}
    >
      <div ref={containerRef} className={styles.dropdownContainer} data-tour="shifts-selection">
        <TreeSelect
          showSearch
          open={true}
          dropdownStyle={{
            borderRadius: '5px',
            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.15)',
            border: '1px solid #00000034',
            position: 'absolute',
            zIndex: 1,
          }}
          getPopupContainer={() => containerRef.current!}
          placeholder="סינון לפי"
          treeData={treeData}
          treeCheckable
          showCheckedStrategy={TreeSelect.SHOW_PARENT}
          treeNodeLabelProp="title"
          onChange={handleChange}
          value={selectedKeys}
          maxTagCount={3}
          className={styles.menuStyle}
        />
      </div>
    </ConfigProvider>
  );
});

export default ShiftsSelection;