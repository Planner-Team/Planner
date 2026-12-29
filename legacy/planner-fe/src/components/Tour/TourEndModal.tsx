import { useEffect } from 'react';
import { Modal } from 'antd';
import { BsArrowLeft, BsCheckLg, BsStars } from 'react-icons/bs';
import './appTour.css';

interface TourEndModalProps {
  open: boolean;
  onClose: () => void;
  /** Tour-specific completion sentence (falls back to a generic one). */
  text?: string;
  /** Name of the next tour in the sequence, when one is available for this role. */
  nextTitle?: string;
  /** Navigate to the next tour's page and start it. */
  onNext?: () => void;
}

/**
 * Completion screen shown after the user finishes the guided tour
 * (clicking "סיום" or pressing Enter on the final step).
 */
const TourEndModal = ({
  open,
  onClose,
  text,
  nextTitle,
  onNext,
}: TourEndModalProps) => {
  const hasNext = Boolean(nextTitle && onNext);
  // Enter (or the tour's forward arrow) activates the primary button. If a
  // button already has focus, let Enter's native click handle it.
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.repeat) return;
      if (e.key !== 'Enter' && e.key !== 'ArrowLeft') return;
      const active = document.activeElement as HTMLElement | null;
      if (
        e.key === 'Enter' &&
        active?.tagName === 'BUTTON' &&
        active.closest('.planner-tour-end-modal')
      ) {
        return;
      }
      e.preventDefault();
      if (hasNext && onNext) onNext();
      else onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, hasNext, onNext, onClose]);

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      centered
      closable={false}
      width={420}
      zIndex={5000}
      transitionName=""
      maskTransitionName=""
      className="planner-tour-end-modal"
    >
      <div className="planner-tour-end" dir="rtl">
        <div className="planner-tour-end-badge">
          <BsStars className="planner-tour-end-star planner-tour-end-star--a" />
          <BsStars className="planner-tour-end-star planner-tour-end-star--b" />
          <BsCheckLg />
        </div>
        <h2 className="planner-tour-end-title">הסיור הושלם!</h2>
        <p className="planner-tour-end-text">
          {text ?? 'מעולה — הכרתם את המסך הזה.'}
        </p>
        {nextTitle && (
          <p className="planner-tour-end-next">
            הסיור הבא: <strong>{nextTitle}</strong>
          </p>
        )}
        <p className="planner-tour-end-hint">
          אפשר לחזור לסיור בכל עת מכפתור המצפן שבתפריט.
        </p>
        {hasNext ? (
          <div className="planner-tour-end-actions">
            <button
              type="button"
              className="planner-tour-end-btn"
              onClick={onNext}
            >
              קדימה
              <BsArrowLeft className="planner-tour-end-btn-icon" />
            </button>
            <button
              type="button"
              className="planner-tour-end-btn planner-tour-end-btn--ghost"
              onClick={onClose}
            >
              סיום
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="planner-tour-end-btn"
            onClick={onClose}
          >
            מעולה, קדימה לעבודה
          </button>
        )}
      </div>
    </Modal>
  );
};

export default TourEndModal;
