import styles from './DepartmentTable.module.css';
const UserCardComponent = ({ user, matchingSlots, shift }) => {
  const getSlotStatus = (user, slots, shift) => {
    const userSlots = slots.filter((slot) =>
      slot?.users?.some((userInSlot) => userInSlot._id === user._id),
    );

    const hasSlotButNotInShift =
      userSlots.length > 0 &&
      !userSlots.some((slot) => slot.shift._id === shift._id);
    const hasSlotInShift = userSlots.some(
      (slot) => slot.shift._id === shift._id,
    );

    return {
      hasSlotButNotInShift,
      hasSlotInShift,
    };
  };

  const getUserColor = (user, slots, shift) => {
    const slotStatus = getSlotStatus(user, slots, shift);
    return slotStatus.hasSlotButNotInShift
      ? 'rgb(255, 136, 0)'
      : slotStatus.hasSlotInShift
        ? 'red'
        : 'green';
  };

  return (
    <div
      className={styles['user-card']}
      style={{ background: getUserColor(user, matchingSlots, shift) }}
    >
      <span style={{ fontSize: 12 }}>
        {user.name.length > 13 ? user.name.substring(0, 12) + '...' : user.name}
      </span>
    </div>
  );
};

export default UserCardComponent;
