import React, { useEffect } from 'react';
import { Select, ConfigProvider } from 'antd';
import styles from './SelectTeam.module.css';
import { Team } from '../../../utils/types';
import { observer } from 'mobx-react';
import { useAppState } from '../../../state/appState';
import { DEFAULT_HOME_VIEW, getHomeView } from '../../../utils/viewStorage';

const { Option } = Select;

const SelectTeam: React.FC = observer(() => {
  const appState = useAppState();
  const handleChange = (teamName: string) => {
    const currentTeam: Team | undefined = appState.myTeams?.find(
      (team) => team.name === teamName,
    );
    appState.fetchMyTeams(true);
    appState.setDisplayConfig(getHomeView() ?? DEFAULT_HOME_VIEW);
    appState.activeTeamId = currentTeam?._id?.toString() ?? null;
    appState.displayPermission = currentTeam?.display ?? null;
  };

  const teams = appState.myTeams ?? [];
  // With a single team there is nothing to switch to - show it read-only.
  const hasMultipleTeams = teams.length > 1;
  const teamName =
    teams.find((t) => t._id?.toString() === appState.activeTeamId)?.name ??
    'No Data';

  return (
    <div
      className={`${styles.selectContainer} ${hasMultipleTeams ? '' : styles.singleTeam}`}
      data-tour="select-team"
    >
      <i className="bi bi-people" />
      <ConfigProvider
        theme={{
          components: {
            Select: {
              optionSelectedFontWeight: 'bold',
              fontWeightStrong: 1000,
              fontSize: 14,
            },
          },
          token: {
            fontSize: 14,
          },
        }}
      >
        <Select
          disabled={!hasMultipleTeams}
          suffixIcon={hasMultipleTeams ? undefined : null}
          showSearch // active la zone de saisie
          optionFilterProp="children" // champ utilisé pour le filtrage (ici le texte affiché)
          filterOption={(input, option) => {
            // option?.label ou option?.children selon ce que vous avez mis dans l’Option
            const label = (option?.value ?? option?.children) as string;
            return label.toLowerCase().includes(input.toLowerCase());
          }}
          value={teamName}
          style={{
            width: '13vw',
            border: 'none',
            height: '3vh',
          }}
          onChange={(team) => handleChange(team)}
          variant="borderless"
          direction="rtl"
          optionLabelProp="label"
        >
          {teams.map((team) => (
            <Option
              key={team._id?.toString() ?? `${Math.random()}`}
              value={team.name}
              label={<span style={{ fontWeight: 'bold' }}>{team.name}</span>}
            >
              {team.name}
            </Option>
          ))}
        </Select>
      </ConfigProvider>
    </div>
  );
});
export default SelectTeam;
