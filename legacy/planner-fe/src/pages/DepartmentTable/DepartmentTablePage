import { Button, Empty, Popconfirm } from 'antd';
import { observer } from 'mobx-react';
import React, { useEffect, useRef, useState } from 'react';
import { getAllInterteamtables } from '../../services/apiService';
import { useAppState } from '../../state/appState';
import ConfigTableModal from './ConfigTableModal/ConfigTableModal';
import DepartmentTable from './DepartmentTable';
import DepartmentTableHeader from './DepartmentTableHeader';
import { IInterTeamTablePopulate, Shift } from '../../utils/types';
import { addWeeks, endOfWeek, startOfWeek } from 'date-fns';
import { DeleteFilled, DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import html2canvas from 'html2canvas';
import handleGenerateExcel from '../../utils/excelTable';

const DepartmentTablePage = observer(() => {
  const appState = useAppState();
  const [interTeamTables, setInterTeamTables] = useState<
    IInterTeamTablePopulate[]
  >([]);
  const [interTeamTablesDisplay, setInterTeamTablesDisplay] = useState<any>(
    interTeamTables[0],
  );
  const [isOpenDeleteModal, setIsOpenDeleteModal] = useState<boolean>(false);
  const [isOpenModal, setIsOpenModal] = useState<boolean>(false);
  const [stepKey, setStepKey] = useState<number>(0);
  const [modalMode, setModalMode] = useState('');
  const [toUpdate, setToUpdate] = useState<boolean>(false);
  const tableContainerRef = useRef(null);

  useEffect(() => {
    setStepKey((prev) => prev + 1);
  }, [isOpenModal]);

  useEffect(() => {
    const fetchTables = async () => {
      const AllInterteamtables = await getAllInterteamtables(false);
      setInterTeamTables(AllInterteamtables);
      setInterTeamTablesDisplay(AllInterteamtables[0]);
    };
    fetchTables();
  }, [toUpdate, appState.userInfo?.role]);

  const getDatesInRange = () => {
    const dateOptions: Intl.DateTimeFormatOptions = {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    };

    const formatter = new Intl.DateTimeFormat('en-US', dateOptions);

    const start = startOfWeek(appState.selectedDate);
    const end = endOfWeek(addWeeks(appState.selectedDate, 1));

    const datesInRange: string[] = [];
    let currentDate = new Date(start);

    while (currentDate <= end) {
      datesInRange.push(formatter.format(currentDate));
      currentDate.setDate(currentDate.getDate() + 1);
    }
  };

  const handleDownload = async () => {
    if (tableContainerRef.current) {
      const canvas = await html2canvas(tableContainerRef.current);
      const imageDataURL = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = imageDataURL;
      link.download = 'screenshot.png';
      link.click();
    } else {
      console.error('Element not found');
    }
  };
  const handleDeleteTable = async () => {
    await appState.deleteTable(interTeamTablesDisplay._id);
    setToUpdate(!toUpdate);
  };
  useEffect(() => {
    getDatesInRange();
  }, []);

  const haveTable = interTeamTables.length > 0;
  return (
    <div>
      {interTeamTables.length > 0 ? (
        <React.Fragment>
          <DepartmentTableHeader
            interTeamTables={interTeamTables}
            setInterTeamTablesDisplay={setInterTeamTablesDisplay}
            interTeamTablesDisplay={interTeamTablesDisplay}
          />
          <div ref={tableContainerRef}>
            <DepartmentTable
              interTeamTable={interTeamTablesDisplay}
              draftMode={false}
            />
          </div>
        </React.Fragment>
      ) : (
        <Empty description={'אין טבלאות '} />
      )}

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          margin: '10px',
        }}
      >
        {appState.userInfo?.role !== 'teamLead' && (
          <div>
            <Button
              type="default"
              icon={<PlusOutlined />}
              onClick={() => {
                setModalMode('create');
                setIsOpenModal(true);
              }}
            >
              יצירת טבלה
            </Button>

            {haveTable && (
              <React.Fragment>
                <Button
                  onClick={() => {
                    setModalMode('update');
                    setIsOpenModal(true);
                  }}
                >
                  עדכון טבלה
                </Button>

                <Popconfirm
                  open={isOpenDeleteModal}
                  title="האם אתה בטוח למחוק את הטבלה"
                  onConfirm={() => {
                    handleDeleteTable();
                    setIsOpenDeleteModal(false);
                  }}
                  onCancel={() => setIsOpenDeleteModal(false)}
                >
                  <Button
                    style={{ backgroundColor: 'black', color: 'white' }}
                    onClick={() => setIsOpenDeleteModal(true)}
                  >
                    מחיקת טבלה
                  </Button>
                </Popconfirm>
              </React.Fragment>
            )}
          </div>
        )}
        {haveTable && (
          <div>
            <Button
              style={{ backgroundColor: 'black', color: 'white' }}
              onClick={() =>
                handleGenerateExcel(appState, [interTeamTablesDisplay], true)
              }
            >
              הורדה לאקסל
            </Button>
            <Button
              style={{ backgroundColor: 'black', color: 'white' }}
              onClick={() => handleGenerateExcel(appState, interTeamTables)}
            >
              הורדת אקסל כל הטבלאות
            </Button>

            <Button
              style={{ backgroundColor: 'black', color: 'white' }}
              onClick={handleDownload}
            >
              הורדת תמונה
            </Button>
          </div>
        )}
      </div>
      <ConfigTableModal
        key={stepKey}
        isOpen={isOpenModal}
        handleClose={() => setIsOpenModal(false)}
        mode={modalMode}
        table={modalMode === 'update' ? interTeamTablesDisplay : undefined}
        setToUpdate={setToUpdate}
        isBlock={false}
      />
    </div>
  );
});

export default DepartmentTablePage;
