import React, { useEffect, useState } from 'react';
import { ConfigProvider, TreeSelect } from 'antd';
import './index.css';
import { observer } from 'mobx-react';
import { useAppState } from '../../../state/appState';
import he_IL from 'antd/lib/locale/he_IL';

const TeamSelect: React.FC = observer(() => {
  const appState = useAppState();

  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);

  const handleChange = (values: string[]) => {
    appState.updateSelectedTeams(values);
    setSelectedKeys(values);
  };

  useEffect(() => {
    setSelectedKeys(appState.myTeams?.map((team) => team?.name));
    appState.updateSelectedTeams(appState.myTeams?.map((team) => team?.name));
  }, [appState.myTeams]);

  const categories = appState.myTeams?.map((team) => team?.name);
  const treeData = categories?.map((category) => ({
    title: category,
    value: category,
    key: category,
  }));

  const [inFocus, setInFocus] = useState<boolean>(false);

  return (
    <ConfigProvider locale={he_IL} direction="rtl">
      <TreeSelect
        showSearch
        data-tour="team-select"
        suffixIcon={null}
        style={{ width: '17vw', marginRight: '2vh' }}
        className="tree"
        dropdownStyle={{
          zIndex: 1,
          overflow: 'hidden',
          position: 'fixed',
        }}
        placeholder={
          <div style={{ fontWeight: 'bold', fontSize: '1rem' }}>
            בחר צוותים להצגה
          </div>
        }
        treeData={treeData}
        treeCheckable
        open={inFocus}
        showCheckedStrategy={TreeSelect.SHOW_PARENT}
        treeNodeLabelProp="title"
        onChange={handleChange}
        defaultValue={appState.myTeams?.map((team) => team.name)}
        value={selectedKeys}
        onFocus={() => setInFocus(true)}
        onBlur={() => setInFocus(false)}
      />
    </ConfigProvider>
  );
});

export default TeamSelect;
