import style from './AllShiftsLists.module.css';
import { observer } from 'mobx-react';
import { useAppState } from '../../../../state/appState';

interface AllShiftsListsProps {
  onlyChores?: boolean;
}

const EmptyBox = ({ text }: { text: string }) => (
  <div className={style.emptyBox}>{text}</div>
);

const AllShiftsLists = observer((props: AllShiftsListsProps) => {
  const appState = useAppState();

  const shifts = appState.activeTeamShiftsAllTypes?.filter(
    (shift) => shift.type === 'shift' && !shift.archives,
  ) ?? [];

  const chores = appState.activeTeamShiftsAllTypes?.filter(
    (shift) => shift.type === 'chore' && !shift.archives,
  ) ?? [];

  const absences = appState.activeTeamShiftsAllTypes?.filter(
    (shift) => shift.type === 'absence' && !shift.archives,
  ) ?? [];

  return (
    <div className={style.wrapper} data-tour="all-shifts-lists">
      {!props.onlyChores && (
        <div className={style.section}>
          <div className={style.title}>משמרות הצוות</div>
          <div className={style.list}>
            {shifts.length > 0 ? (
              shifts.map((shift) => (
                <div
                  key={shift._id?.toString()}
                  className={style.item}
                  style={{
                    backgroundColor:
                      shift.color !== ''
                        ? shift.color
                        : 'rgba(128, 196, 223, 0.5)',
                  }}
                >
                  <div style={{ fontWeight: 700 }}>{shift.title}</div>
                  <div style={{ fontSize: '.7rem' }}>
                    {shift.startTime} - {shift.endTime}
                  </div>
                </div>
              ))
            ) : (
              <EmptyBox text="אין משמרות" />
            )}
          </div>
        </div>
      )}

      <div className={style.section}>
        <div className={style.title}>מטלות הצוות</div>
        <div className={style.list}>
          {chores.length > 0 ? (
            chores.map((shift) => (
              <div
                key={shift._id?.toString()}
                className={style.item}
                style={{
                  backgroundColor:
                    shift.color !== ''
                      ? shift.color
                      : 'rgba(128, 196, 223, 0.5)',
                }}
              >
                <div style={{ fontWeight: 700 }}>{shift.title}</div>
                <div style={{ fontSize: '.7rem' }}>
                  {shift.startTime} - {shift.endTime}
                </div>
              </div>
            ))
          ) : (
            <EmptyBox text="אין מטלות" />
          )}
        </div>
      </div>

      {!props.onlyChores && (
        <div className={style.section}>
          <div className={style.title}>חופשי הצוות</div>
          <div className={style.list}>
            {absences.length > 0 ? (
              absences.map((shift) => (
                <div
                  key={shift._id?.toString()}
                  className={style.item}
                  style={{
                    backgroundColor:
                      shift.color !== ''
                        ? shift.color
                        : 'rgba(128, 196, 223, 0.5)',
                  }}
                >
                  <div style={{ fontWeight: 700 }}>{shift.title}</div>
                  <div style={{ fontSize: '.7rem' }}>
                    {shift.startTime} - {shift.endTime}
                  </div>
                </div>
              ))
            ) : (
              <EmptyBox text="אין חופשים" />
            )}
          </div>
        </div>
      )}
    </div>
  );
});

export default AllShiftsLists;