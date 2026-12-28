import { FunctionComponent } from 'react';
import ShiftForm from './ShiftForm';
import { useAppState } from '../../state/appState';
import { Shift } from '../../utils/types';

const ShiftSectionManagement: FunctionComponent = () => {
  const appState = useAppState();
  const handleSave = async (shift: Shift) => {
    await appState.fetchCreateShift(shift);
  };
  return (
    <ShiftForm onSubmit={handleSave} onCancel={() => console.log('cancel')} />
  );
};

export default ShiftSectionManagement;
