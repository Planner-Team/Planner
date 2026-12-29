import React from 'react';
import style from './JobCard.module.css';

type JobCardProps = {
  job: string;
  amount: number;
  color: string;
};

const JobCard = (props: JobCardProps) => {
  return (
    <div className={style['wrap']}>
      <div className={style['text']}>
        <div>{props.job}</div>
        <div>{props.amount}</div>
      </div>
      <div className={style['color']} style={{ backgroundColor: props.color }}></div>
    </div>
  );
};

export default JobCard;
