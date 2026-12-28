import React, { FunctionComponent, useState, useEffect } from 'react';
import styles from './Step1.module.css';
import { Button, Form, Input, message, Select, Tag } from 'antd';
import { observer } from 'mobx-react';
import { useAppState } from '../../../../../state/appState';
import { PopulateShift, Shift } from '../../../../../utils/types';
interface StepProps {
  setStep: React.Dispatch<React.SetStateAction<number>>;
  setName: React.Dispatch<React.SetStateAction<string>>;
  setTableTeams: React.Dispatch<React.SetStateAction<string[]>>;
  setTableShifts: React.Dispatch<
    React.SetStateAction<PopulateShift[] | undefined>
  >;
  setSelectedTableShift: React.Dispatch<React.SetStateAction<string[]>>;
  name: string;
  tableTeams: string[] | undefined;
  tableShifts: PopulateShift[] | undefined;
  selectedTableShift: string[] | undefined;
  isBlock: any;
  onSave: (value: any) => void;
}

const Step1: FunctionComponent<StepProps> = observer(
  ({
    setStep,
    setName,
    setTableTeams,
    setSelectedTableShift,
    tableShifts,
    tableTeams,
    name,
    selectedTableShift,
    isBlock,
    onSave,
  }) => {
    const appState = useAppState();
    const [errors, setErrors] = useState({
      name: false,
      teams: false,
      shifts: false,
    });
    const nextStep = () => {
      if (validateInputs()) {
        if (isBlock) {
          onSave([]);
        } else {
          setStep(2);
        }
      }
    };
    function validateInputs() {
      let hasError = false;
      let newErrors = {
        name: false,
        teams: false,
        shifts: false,
      };

      if (!name || name.trim() === '') {
        hasError = true;
        newErrors.name = true;
        message.error('חסר שם לטבלה');
      }

      if (!tableTeams || tableTeams.length === 0) {
        hasError = true;
        newErrors.teams = true;
        message.error('צריך לבחור לפחות צוות אחד');
      }

      if (
        (!selectedTableShift || selectedTableShift.length === 0) &&
        !isBlock
      ) {
        hasError = true;
        newErrors.shifts = true;
        message.error('צריך לבחור לפחות משמרת אחת');
      }

      setErrors(newErrors);
      return !hasError;
    }
    function tagRender(props) {
      const { label, value, closable, onClose } = props;
      return (
        <Tag
          color={tableShifts?.find((shift) => shift._id === value)?.color}
          closable={closable}
          onClose={onClose}
          style={{ marginRight: 3, marginBottom: 3 }}
        >
          {label}
        </Tag>
      );
    }
    return (
      <>
        <div style={{ margin: 40 }}>
          <label>שם הטבלה</label>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            style={{
              marginTop: 3,
              marginBottom: 10,
              borderColor: errors.name ? 'red' : '',
            }}
          />
          <label>צוותים</label>
          <Form.Item
            required
            validateStatus={errors.teams ? 'error' : 'success'}
            style={{ marginBottom: 10 }}
          >
            <Select
              showSearch // active la zone de saisie
              optionFilterProp="children" // champ utilisé pour le filtrage (ici le texte affiché)
              filterOption={(input, option) => {
                // option?.label ou option?.children selon ce que vous avez mis dans l’Option
                const label = option?.children as unknown as string;
                return label.toLowerCase().includes(input.toLowerCase());
              }}
              mode="multiple"
              value={tableTeams}
              onChange={(value) => {
                setTableTeams(value);
              }}
              style={{
                width: '100%',
                marginTop: 3,
                marginBottom: 10,
                borderColor: errors.teams ? 'red' : '',
              }}
            >
              {appState.myTeams.map((team) => (
                <Select.Option
                  key={team._id?.toString() ?? `${Math.random()}`}
                  value={team._id}
                >
                  {team.name}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>

          {!isBlock && (
            <>
              <label>משמרות</label>
              <Form.Item
                required
                validateStatus={errors.shifts ? 'error' : 'success'}
              >
                <Select
                  mode="multiple"
                  tagRender={tagRender}
                  value={selectedTableShift}
                  onChange={(value) => {
                    setSelectedTableShift(value);
                  }}
                  style={{
                    width: '100%',
                    marginTop: 3,
                    marginBottom: 10,
                    borderColor: errors.shifts ? 'red' : '',
                  }}
                >
                  {tableShifts?.map((shift) => (
                    <Select.Option value={shift._id}>
                      {shift.team[0].name + ' - ' + shift.title}
                    </Select.Option>
                  ))}
                </Select>
              </Form.Item>
            </>
          )}
        </div>
        <div
          style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 30 }}
        >
          <Button type="primary" onClick={nextStep}>
            הבא
          </Button>
        </div>
      </>
    );
  },
);

export default Step1;
