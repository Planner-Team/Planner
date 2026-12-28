import React, { FunctionComponent, useState, useEffect } from 'react';
import {
  IGroupPopulate,
  IInterTeamTable,
  IInterTeamTablePopulate,
  PopulateShift,
} from '../../../utils/types';
import { ConfigProvider, Modal } from 'antd';
import styles from './ConfigTable.module.css';
import { AnimatePresence, motion } from 'framer-motion';
import Step1 from './Steps/Step1/Step1';
import Step2 from './Steps/Step2/Step2';
import {
  getShifts,
  createTable,
  updateTable,
  getAllInterteamtables,
} from '../../../services/apiService';
import { useAppState } from '../../../state/appState';

interface ConfigTableModalProps {
  isOpen: boolean;
  handleClose: () => void;
  table?: IInterTeamTablePopulate | undefined;
  mode: string;
  setToUpdate?: React.Dispatch<React.SetStateAction<boolean>>;
  setTheTable?: ({}) => void;
  setInterTeamTables?: any;
  isBlock: boolean;
}
interface Group {
  id: string;
  name: string;
  shifts: string[];
}

const ConfigTableModal: FunctionComponent<ConfigTableModalProps> = ({
  isOpen,
  handleClose,
  table,
  mode,
  setToUpdate,
  setTheTable,
  isBlock,
  setInterTeamTables,
}) => {
  const [step, setStep] = useState<number>(1);
  const [name, setName] = useState<string>(table?.name ?? '');
  const [tableTeams, setTableTeams] = useState<string[]>(
    table ? table.teams.map((team) => team?.toString()) : [],
  );
  const [tableShifts, setTableShifts] = useState<PopulateShift[]>();
  const [selectedTableShift, setSelectedTableShift] = useState<string[]>(
    table
      ? table.groups.flatMap((group) =>
          group.shifts.map((shift) => shift?._id?.toString() ?? ''),
        )
      : [],
  );
  const [groups, setGroups] = useState<Group[]>(
    table
      ? table?.groups.map((group: IGroupPopulate, index) => ({
          id: `group-${index + 1}`,
          name: group.name,
          shifts: group.shifts.map(
            (shift: PopulateShift) => shift?._id?.toString() ?? '',
          ),
        }))
      : [],
  );
  const appState = useAppState();

  useEffect(() => {
    if (table) {
      setName(table.name);
      setTableTeams(table.teams.map((team) => team?.toString()));
    }
  }, [table]);

  useEffect(() => {
    if (tableTeams && tableTeams.length > 0 && !isBlock) {
      Promise.all(tableTeams.map((teamId) => getShifts(teamId))).then(
        (results) => {
          const allShifts = results
            .flat()
            .filter((result) => result?.type === 'shift');
          setTableShifts(allShifts);
        },
      );
    } else {
      setTableShifts([]);
    }
  }, [tableTeams]);

  useEffect(() => {
    if (tableShifts && selectedTableShift && !isBlock) {
      const newSelectedTableShift = selectedTableShift.filter((id) => {
        return tableShifts.some((shift) => shift?._id?.toString() === id);
      });

      setSelectedTableShift(newSelectedTableShift);
    }
  }, [tableShifts]);

  useEffect(() => {
    const updatedGroups = groups
      .map((group) => {
        const updatedShifts = group.shifts.filter((shift) =>
          selectedTableShift.includes(shift),
        );
        return { ...group, shifts: updatedShifts };
      })
      .filter((group) => group.shifts.length > 0);

    setGroups(updatedGroups);
  }, [selectedTableShift]);

  const onSave = (value) => {
    if (appState.userInfo?._id && tableTeams) {
      const newTable: IInterTeamTable = {
        name: name,
        createdBy: appState.userInfo?._id,
        teams: tableTeams,
        groups: value.map(({ id, ...group }) => group),
        createdAt: new Date(),
        isBlock: isBlock,
      };

      mode === 'update' && table
        ? updateTable(newTable, table._id)
        : createTable(newTable);

      if (!isBlock) {
        setStep(1);
        setName('');
        setTableTeams([]);
        setTableShifts([]);
        setSelectedTableShift([]);
        getAllInterteamtables(false);
      }
      if (isBlock) {
        if (mode === 'update' && setTheTable) {
          setTheTable({ ...table, teams: tableTeams, _id: table?._id ?? '' });
        } else {
          setInterTeamTables((prev) => [...prev, newTable]);
          setStep(1);
          setName('');
          setTableTeams([]);
        }
      }
      handleClose();
    }
  };

  return (
    <ConfigProvider direction="rtl">
      <Modal
        title={
          <div className={styles['modal_title']}>
            {mode === 'update' ? 'עדכון טבלה' : 'יצירת טבלה'}
          </div>
        }
        open={isOpen}
        className={styles['modal']}
        footer={null}
        onCancel={handleClose}
      >
        {isOpen && (
          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: -100 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 100 }}
                transition={{ duration: 0.5 }}
              >
                <Step1
                  setStep={setStep}
                  setName={setName}
                  setTableTeams={setTableTeams}
                  setTableShifts={setTableShifts}
                  setSelectedTableShift={setSelectedTableShift}
                  name={name}
                  tableTeams={tableTeams}
                  tableShifts={tableShifts}
                  selectedTableShift={selectedTableShift}
                  isBlock={isBlock}
                  onSave={onSave}
                />
              </motion.div>
            )}
            {step === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: -100 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 100 }}
                transition={{ duration: 0.5 }}
              >
                <Step2
                  setStep={setStep}
                  selectedTableShift={selectedTableShift}
                  tableShifts={tableShifts}
                  initialGroups={groups}
                  onSave={onSave}
                  onChange={(newGroups) => setGroups(newGroups)}
                  mode={mode}
                  table={table}
                  tableTeams={tableTeams}
                />
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </Modal>
    </ConfigProvider>
  );
};

export default ConfigTableModal;
