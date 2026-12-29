import React from 'react';
import { Button } from 'antd';
import {
  CheckOutlined,
  CloseOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  ClockCircleOutlined,
  CalendarOutlined,
} from '@ant-design/icons';
import { formatDate, formatRequestDate } from "../../../utils/helpers"
import styles from "../VacationModal/vacationModal.module.css"

interface VacationRequest {
  _id: string;
  requestedBy: string;
  fullName: string;
  teamId: string;
  title: string;
  description: string;
  startDate: string;
  endDate: string;
  startTime?: string | null;
  endTime?: string | null;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  updatedAt: string;
}

interface ApprovalCardProps {
  item: VacationRequest;
  canApprove: boolean;
  onApprove: (id: string, status: 'approved' | 'rejected') => void;
  cardColor: string;
}

const ApprovalCard: React.FC<ApprovalCardProps> = ({
  item,
  canApprove,
  onApprove,
  cardColor
}) => {
  const isOtherType = item.title === 'אחר';
  return (
    <div className={styles.approvalCard}>
      <div
        className={styles.approvalHeader}
        style={{
          backgroundColor: isOtherType ? '#26bfbf' : cardColor,
          color: '#fff'
        }}
      >
        <h3 className={styles.historyTitle}>
          {isOtherType ? (
            <span>מיוחדת</span>
          ) : (
            item.title
          )}
        </h3>
      </div>

      <div className={styles.approvalBody}>
        <div className={styles.approvalUser}>
          <span className={styles.approvalLabel}>מבקש:</span>
          <span className={styles.approvalValue}>
            {item.fullName}
          </span>
        </div>

        <div className={styles.approvalDates}>
          {isOtherType ? (
            <>
              <div className={styles.dateRow}>
                <CalendarOutlined className={styles.approvalIcon} />
                <span className={styles.dateLabel}>התחלה:</span>
                <span className={styles.dateValue}>{formatDate(item.startDate)}</span>
                {item.startTime && (
                  <span className={styles.timeValue}>({item.startTime})</span>
                )}
              </div>
              <div className={styles.dateRowSecond}>
                <span className={styles.dateLabel}>סיום:</span>
                <span className={styles.dateValue}>{formatDate(item.endDate)}</span>
                {item.endTime && (
                  <span className={styles.timeValue}>({item.endTime})</span>
                )}
              </div>
            </>
          ) : (
            <div className={styles.dateRowOld}>
              <CalendarOutlined className={styles.approvalIcon} />
              <span className={styles.dateValue}>
                {formatDate(item.startDate)} - {formatDate(item.endDate)}
              </span>
            </div>
          )}
        </div>

        <div className={styles.approvalDetails}>
          <div className={styles.detailsContent}>
            {item.description || 'אין פירוט'}
          </div>
        </div>

        <div className={styles.requestDate}>
          <ClockCircleOutlined className={styles.requestDateIcon} />
          <span>
            הבקשה נשלחה: {formatRequestDate(item.createdAt)}
          </span>
        </div>
      </div>

      <div className={styles.approvalFooter}>
        {canApprove ? (
          <>
            <Button
              className={styles.approveBtn}
              onClick={() => onApprove(item._id, 'approved')}
              icon={<CheckOutlined />}
            >
              אישור
            </Button>
            <Button
              className={styles.rejectBtn}
              onClick={() => onApprove(item._id, 'rejected')}
              icon={<CloseOutlined />}
              danger
            >
              דחייה
            </Button>
          </>
        ) : (
          <div className={styles.statusBadge} data-status={item.status}>
            {item.status === 'approved' && <><CheckCircleOutlined /> אושר</>}
            {item.status === 'rejected' && <><CloseCircleOutlined /> נדחה</>}
            {item.status === 'pending' && <><ClockCircleOutlined /> ממתין</>}
          </div>
        )}
      </div>
    </div>
  );
};

export default ApprovalCard;