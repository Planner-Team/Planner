import { useEffect } from 'react';
import { Modal } from 'antd';
import { BsStars } from 'react-icons/bs';
import './appTour.css';

interface TourIntroModalProps {
  open: boolean;
  onStart: () => void;
  onClose: () => void;
}

/**
 * Shown before the first step of a tour so the keyboard navigation is
 * explained in its own dialog instead of crowding the first step's popover.
 */
const TourIntroModal = ({ open, onStart, onClose }: TourIntroModalProps) => {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.repeat) return;
      if (e.key === 'Enter' || e.key === 'ArrowLeft') {
        e.preventDefault();
        onStart();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open, onStart, onClose]);

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      centered
      closable={false}
      width={420}
      zIndex={1000}
      className="planner-tour-end-modal planner-tour-intro-modal"
    >
      <div className="planner-tour-end planner-tour-intro" dir="rtl">
        <div className="planner-tour-end-badge">
          <BsStars />
        </div>
        <h2 className="planner-tour-end-title">לפני שמתחילים</h2>
        <p className="planner-tour-end-text">
          אפשר לנווט בין שלבי הסיור בעזרת חצי המקלדת.
        </p>
        <div className="planner-tour-intro-keys">
          <span className="planner-tour-intro-key">
            <span>הקודם</span>
            <kbd>→</kbd>
          </span>
          <span className="planner-tour-intro-key">
            <span>הבא</span>
            <kbd>←</kbd>
          </span>
        </div>
        <button
          type="button"
          className="planner-tour-end-btn"
          onClick={onStart}
        >
          התחל סיור
        </button>
      </div>
    </Modal>
  );
};

export default TourIntroModal;
