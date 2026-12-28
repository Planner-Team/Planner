import { observer } from 'mobx-react';
import { Modal } from 'antd';
import { useAppState } from '../../../../state/appState';
import styles from './AllTasksModal.module.css';
import TaskModal from '../TaskModal';
import type { SlotWithTasks } from '../../../../utils/types';

interface AllTasksModalProps {
  date: Date;
  open: boolean;
  onClose: () => void;
  loading: boolean;
  slotsWithTasks: SlotWithTasks[];
}

const AllTasksModal = observer(
  ({
    date,
    open,
    onClose,
    loading,
    slotsWithTasks,
  }: AllTasksModalProps) => {
    const appState = useAppState();

    return (
      <Modal
        title={
          <div className={styles.modalTitle}>
            <i className="bi bi-clipboard-check" />
            <span>כל המשימות של היום - {date.toLocaleDateString('he-IL')}</span>
          </div>
        }
        open={open}
        onCancel={onClose}
        footer={null}
        className={`${styles.tasksmodal} planner-tour-all-tasks-modal`}
        centered
        destroyOnClose
      >
        <div data-tour="all-tasks-modal">
          {loading && slotsWithTasks.length === 0 ? (
            <div className={styles.loading}>
              <i className="bi bi-arrow-repeat spin" />
              <span>טוען...</span>
            </div>
          ) : slotsWithTasks.length > 0 ? (
            <div className={styles.shiftsList}>
              {slotsWithTasks.map((item) => (
                <div key={item.slot._id} className={styles.shiftCard}>
                  <TaskModal
                    slotTask={item.slotTask}
                    slot={item.slot}
                    userInfo={appState.userInfo}
                    typeOfShift={item.slot.shift?.type || 'shift'}
                    expandAllUsers
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className={styles.emptyState}>
              <i className="bi bi-calendar-x" />
              <span>אין משימות לתצוגה עבור היום</span>
            </div>
          )}
        </div>
      </Modal>
    );
  },
);

export default AllTasksModal;