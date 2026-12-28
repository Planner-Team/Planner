import React from 'react';
import style from './ForthBox.module.css';
import LeftBox, { ForthBoxChildProps } from './LeftBox/LeftBox';
import RightBox from './RightBox/RightBox';

const ForthBox = (props: ForthBoxChildProps) => {
  return (
    <div className={style['wrap']}>
      <LeftBox
        fatherDate={props.fatherDate}
        selectedKeys={props.selectedKeys}
      />
      <RightBox
        fatherDate={props.fatherDate}
        selectedKeys={props.selectedKeys}
      />
    </div>
  );
};

export default ForthBox;
