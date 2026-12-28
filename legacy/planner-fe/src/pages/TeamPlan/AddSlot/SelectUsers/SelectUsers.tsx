import { useState, useRef, useEffect } from 'react';
import styles from './SelectUsers.module.css';
import { PopulateUser } from '../../../../utils/types';
import Photo from '../../../../utils/Photo';
import UserItem from './UserItem/UserItem';

interface UserSelectProps {
  users: PopulateUser[];
  selected: PopulateUser[];
  onChange?: (selected: PopulateUser[]) => void;
}

const SelectUsers = ({ users, selected, onChange } : UserSelectProps) => {
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [clicked, setClicked] = useState<boolean>(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const filteredUsers = users.filter(
    (u) =>
      (u.name + u.username).toLowerCase().includes(query.toLowerCase()) &&
      !selected.find((s) => s._id === u._id),
  );

  const handleSelect = (user: PopulateUser) => {
    const updated = [...selected, user];
    onChange?.(updated);
    setQuery('');
  };

  const handleRemove = (id: string) => {
    const updated = selected.filter((u) => u._id.toString() !== id);
    onChange?.(updated);
  };

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div className={styles['user-select-container']} ref={containerRef}>
      {!clicked && (
        <div
          className={styles['user-select-clickable']}
          onClick={() => {
            setClicked(true);
            setIsOpen(true);
          }}
        >
          {selected.length === 0 && (
            <span className={styles['placeholder']}>בחר משתמשים</span>
          )}
        </div>
      )}
      {clicked && (
        <input
          type="text"
          className={styles['search-input']}
          placeholder="בחר משתמשים"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          autoFocus
          onClick={() => setIsOpen(true)}
        />
      )}
      {isOpen && (
        <div className={styles['dropdown']}>
          <ul className={styles['dropdown-list']}>
            {filteredUsers.map((user) => (
              <li
                key={user._id.toString()}
                onClick={(e) => {
                  e.stopPropagation();
                  handleSelect(user);
                }}
                className={styles['dropdown-item']}
              >
                <Photo
                  big={true}
                  workId={user.workId}
                  username={user.username}
                  name={user.name}
                />
                <span className={styles['user-name']}>{user.name}</span>
                <span className={styles['user-email']}>&lt;{user.username}&gt;</span>
              </li>
            ))}
            {filteredUsers.length === 0 && (
              <li className={styles['no-result']}>בחר משתמשים</li>
            )}
          </ul>
        </div>
      )}
      {selected.length > 0 && (
        <div className={styles['selected-list']}>
          {selected.map((user) => (
            <UserItem user={user} handleRemove={handleRemove} />
          ))}
        </div>
      )}
    </div>
  );
};

export default SelectUsers;