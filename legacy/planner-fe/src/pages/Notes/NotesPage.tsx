import React, { useEffect, useState } from 'react';
import { Types } from 'mongoose';
import { observer } from 'mobx-react';
import { useAppState } from '../../state/appState';
import ShiftBoard from '../AssignPage/shiftBoard/ShiftBoard';

const NotesPage = observer(() => {
  const appState = useAppState();

  const [allowRemove, setAllowRemove] = useState<boolean>(false);

  const deleteSlot = async (slotId: Types.ObjectId) => {
    await appState.deleteSlot(slotId.toString());
    setAllowRemove(false);
  };

  useEffect(() => {
    appState.setDisplayType('week');
  }, []);
  return (
    <div
      style={{
        display: 'flex',
        marginTop: "8vh",
        justifyContent: 'center',
      }}
    >
      {/* <ShiftBoard
        type="notes"
        setAllowRemove={setAllowRemove}
        slots={[]}
        deleteSlot={deleteSlot}
      /> */}
    </div>
  );
});

export default NotesPage;
