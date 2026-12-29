import React from 'react';
import Photo from '../../../utils/Photo';
import activeUsersIcon from '../../../media/Definitions/radix-icons_person-1.svg';
import notActiveUsersIcon from '../../../media/Definitions/radix-icons_person.svg';
import lessUsersIcon from '../../../media/Definitions/onCall.svg';

interface UserStatsTooltipProps {
  pontificalUsers: any[];
  abcenseUsers: any[];
  milUsers: any[];
}

const UserStatsTooltip: React.FC<UserStatsTooltipProps> = ({
  pontificalUsers,
  abcenseUsers,
  milUsers,
}) => {
  const sections = [
    { users: pontificalUsers, icon: activeUsersIcon, label: 'נוכח בעבודה' },
    { users: abcenseUsers, icon: notActiveUsersIcon, label: 'לא נוכח בעבודה' },
    { users: milUsers, icon: lessUsersIcon, label: 'onCall' },
  ];

  return (
    <div className="statsIconsContainerTooltip">
      {sections.map(
        (section, index) =>
          section.users.length > 0 && (
            <div key={index} className="cell">
              <div className="header-container">
                <img
                  className="milIcon"
                  src={section.icon}
                  style={{ height: 30 }}
                />
                <label style={{ color: 'black', marginRight: 20 }} htmlFor="">
                  {section.label}
                </label>
              </div>
              {section.users.map((user) => (
                <div className="cell-row" key={user.username}>
                  <Photo
                    big={true}
                    workId={user.workid}
                    username={user.username}
                    size={20}
                    name={user.name}
                  />
                  <label style={{ color: 'black', marginRight: 20 }} htmlFor="">
                    {user.name}
                  </label>
                </div>
              ))}
              {index !== 2 && (
                <hr style={{ width: '80%', borderTop: '1px solid #ccc' }} />
              )}
            </div>
          ),
      )}
    </div>
  );
};

export default UserStatsTooltip;
