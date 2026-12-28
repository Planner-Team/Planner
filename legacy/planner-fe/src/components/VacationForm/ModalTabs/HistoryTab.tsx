import React from 'react';
import { CheckCircleOutlined, CloseCircleOutlined } from '@ant-design/icons';
import { InboxOutlined } from '@ant-design/icons';
import { getAbsenceColor } from '../../../utils/helpers';
import { Shift } from '../../../utils/types';
import HistoryCard from './HistoryCard';
import styles from  "../VacationModal/vacationModal.module.css"

interface HistoryTabProps {
  data: any[];
  activeTeamShiftsAllTypes: Shift[];
}

const HistoryTab: React.FC<HistoryTabProps> = ({ data, activeTeamShiftsAllTypes }) => {
  const approvedCount = data.filter((item) => item.status === 'approved').length;
  const rejectedCount = data.filter((item) => item.status === 'rejected').length;

  if (!data || data.length === 0) {
    return (
      <div className={styles.emptyState}>
        <InboxOutlined className={styles.emptyIcon} />
        <p>אין היסטוריה</p>
      </div>
    );
  }

  return (
    <div className={styles.historyContainer}>
      <div className={styles.historySummary}>
        <div className={styles.summaryItem} data-type="approved">
          <CheckCircleOutlined />
          <span>אושרו: {approvedCount}</span>
        </div>
        <div className={styles.summaryItem} data-type="rejected">
          <CloseCircleOutlined />
          <span>נדחו: {rejectedCount}</span>
        </div>
      </div>
      
      <div className={styles.historyGrid}>
        {data.map((item) => (
          <HistoryCard 
            key={item._id?.toString() || item.id?.toString()} 
            item={item} 
            cardColor={getAbsenceColor(item.title, activeTeamShiftsAllTypes)}
          />
        ))}
      </div>
    </div>
  );
};

export default HistoryTab;