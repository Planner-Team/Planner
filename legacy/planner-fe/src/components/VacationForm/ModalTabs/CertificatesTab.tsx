import React from 'react';
import { notification } from 'antd';
import axios from 'axios';
import { InboxOutlined } from '@ant-design/icons';
import { getAbsenceColor } from '../../../utils/helpers';
import { Shift } from '../../../utils/types';
import ApprovalCard from './ApprovalCard';
import styles from  "../VacationModal/vacationModal.module.css"

interface CertificatesTabProps {
  data: any[];
  currentUserRole: string | undefined;
  activeTeamShiftsAllTypes: Shift[];
  onRefresh: () => void;
}

const CertificatesTab: React.FC<CertificatesTabProps> = ({ 
  data, 
  currentUserRole, 
  activeTeamShiftsAllTypes, 
  onRefresh 
}) => {
  const myUrl = process.env.REACT_APP_SERVER;
  const userToken = document.cookie.match(/user-token=([^;]+)/);
  const canApprove = ['departmentLead', 'departmentHead', 'teamLead']
    .includes(currentUserRole || '');

  const handleApprove = async (id: string, status: 'approved' | 'rejected') => {
    try {
      const response = await axios.put(
        `${myUrl}/vacation/update-request`,
        { reqId: id, approved: status === 'approved' },
        { withCredentials: true, headers: { Authorization: `Bearer ${userToken && userToken[1]}` } }
      );
      if (response.status === 200) {
        notification.success({
          message: status === 'approved' ? 'הבקשה אושרה בהצלחה!' : 'הבקשה נדחתה',
          placement: 'topRight',
        });
        onRefresh();
      }
    } catch {
      notification.error({ message: 'שגיאה בעדכון הבקשה', placement: 'topRight' });
    }
  };

  if (!data || data.length === 0) {
    return (
      <div className={styles.emptyState}>
        <InboxOutlined className={styles.emptyIcon} />
        <p>אין בקשות לאישור</p>
      </div>
    );
  }

  return (
    <div className={styles.certificatesContainer}>
      <div className={styles.certificatesHeader}>
        <h3>בקשות ממתינות לאישור</h3>
        <span className={styles.countBadge}>{data.length}</span>
      </div>
      
      <div className={styles.certificatesGrid}>
        {data.map((item) => (
          <ApprovalCard
            key={item._id?.toString() || item.id?.toString()}
            item={item}
            canApprove={canApprove}
            onApprove={handleApprove}
            cardColor={getAbsenceColor(item.title, activeTeamShiftsAllTypes)}
          />
        ))}
      </div>
    </div>
  );
};

export default CertificatesTab;