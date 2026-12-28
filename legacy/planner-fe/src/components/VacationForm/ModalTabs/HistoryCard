import React from 'react';
import {
  CheckCircleOutlined,
  CloseCircleOutlined,
  ClockCircleOutlined,
  CalendarOutlined
} from '@ant-design/icons';
import { formatDate, formatRequestDate } from '../../../utils/helpers';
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
  teamLeadApproved: string | null;
  departmentLeadApproved: string | null;
  updatedByName?: string;
  createdAt: string;
  updatedAt: string;
}

interface HistoryCardProps {
  item: VacationRequest;
  cardColor: string;
}

const HistoryCard: React.FC<HistoryCardProps> = ({ item, cardColor }) => {
  const isOtherType = item.title === 'אחר';
  const isApproved = item.status === 'approved';
  const isRejected = item.status === 'rejected';

  const getHeaderColor = () => {
    if (isOtherType) return '#26bfbf';
    return cardColor || '#26bfbf';
  };

  return (
    <div className={styles.historyCard}>
      <div
        className={`${styles.historyHeader} dark-color-exact`}
        style={{ backgroundColor: getHeaderColor(), color: '#fff' }}
      >
        <h3 className={styles.historyTitle}>
          {isOtherType ? (
            <span>מיוחדת</span>
          ) : (
            item.title
          )}
        </h3>
      </div>

      <div className={styles.historyBody}>
        <div className={styles.historyUser}>
          <span className={styles.historyLabel}>מבקש:</span>
          <span className={styles.historyValue}>
            {item.fullName}
          </span>
        </div>

        <div className={styles.historyDates}>
          {isOtherType ? (
            <>
              <div className={styles.dateRow}>
                <CalendarOutlined className={styles.historyIcon} />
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
              <CalendarOutlined className={styles.historyIcon} />
              <span className={styles.historyDateRange}>
                {formatDate(item.startDate)} - {formatDate(item.endDate)}
              </span>
            </div>
          )}
        </div>

        <div className={styles.historyDetails}>
          <div className={styles.historyDetailsContent}>
            {item.description || 'אין פירוט'}
          </div>
        </div>

        <div className={styles.historyRequestDate}>
          <ClockCircleOutlined className={styles.historyRequestDateIcon} />
          <span>
            הבקשה נשלחה: {formatRequestDate(item.createdAt)}
          </span>
        </div>

        {(isApproved || isRejected) && item.updatedByName && (
          <div className={styles.historyResponse}>
            <span className={styles.historyResponseLabel}>
              {isApproved ? 'אושר על ידי:' : 'נדחה על ידי:'}
            </span>
            <span className={styles.historyResponseValue}>{item.updatedByName}</span>
            {item.updatedAt && (
              <span className={styles.historyResponseDate}>
                בתאריך {formatRequestDate(item.updatedAt)}
              </span>
            )}
          </div>
        )}
      </div>

      <div className={styles.historyFooter}>
        <div className={styles.statusBadge} data-status={item.status}>
          {isApproved && <><CheckCircleOutlined /> אושר</>}
          {isRejected && <><CloseCircleOutlined /> נדחה</>}
          {item.status === 'pending' && <><ClockCircleOutlined /> ממתין</>}
        </div>
      </div>
    </div>
  );
};

export default HistoryCard;