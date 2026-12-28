import React, { FunctionComponent, useState } from 'react';
import { PopulateUser } from '../../../../../utils/types';
import Photo from '../../../../../utils/Photo';
import { CloseOutlined } from '@ant-design/icons';
import styles from './UserItem.module.css';

interface Props {
  user: PopulateUser;
  handleRemove: (id: string) => void;
}

const UserItem: FunctionComponent<Props> = ({ user, handleRemove }) => {
  const [hoverItem, setHoverItem] = useState<boolean>(false);
  return (
    <div
      onMouseEnter={() => setHoverItem(true)}
      onMouseLeave={() => setHoverItem(false)}
      key={user._id.toString()}
      className={styles['chip']}
    >
      <div className={styles['item-info']}>
        <Photo
          big={false}
          workId={user.workId}
          username={user.username}
          name={user.name}
        />
        <span>{user.name}</span>
      </div>
      {hoverItem && (
        <button
          className={styles['close-button']}
          onClick={() => handleRemove(user._id.toString())}
        >
          <CloseOutlined />
        </button>
      )}
    </div>
  );
};

export default UserItem;
