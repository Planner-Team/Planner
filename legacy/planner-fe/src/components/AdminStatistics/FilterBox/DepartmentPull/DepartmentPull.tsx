import style from './DepartmentPull.module.css';
import { observer } from 'mobx-react';
import { useAppState } from '../../../../state/appState';
import { Department  } from '../../../../utils/types';
import DepartmentCard from './DepartmentCard/DepartmentCard';
import { FilterChildrenProps } from '../SideFilter/SideFilter';
import { topColors } from '../../ThirdBox/RightBox/RightBox';

const DepartmentPull = observer((props: FilterChildrenProps) => {
  const appState = useAppState();

  const sortedDepartments = appState.allDepartments?.slice();

  return (
    <div
      className={style['wrap']}
      style={{
        borderTop: `3px solid ${topColors[Math.floor(Math.random() * 10)]}`,
      }}
    >
      {sortedDepartments.length > 0 &&
        sortedDepartments?.map((department: Department) => {
          const obj = { key: department._id, obj: department };
          return (
            <DepartmentCard
              setIsSelectedAll={props.setIsSelectedAll}
              setSelectedUsers={props.setSelectedUsers}
              department={obj}
              selectedKeys={props.selectedKeys}
              setSelectedKeys={props.setSelectedKeys}
              key={department._id}
            />
          );
        })}
    </div>
  );
});

export default DepartmentPull;
