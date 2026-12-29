import React, { useEffect, useState } from 'react';
import style from './LeftBox.module.css';
import { observer } from 'mobx-react';
import { jobs, ThirdBoxChildProps, topColors } from '../RightBox/RightBox';
import dayjs from 'dayjs';
import { useAppState } from '../../../../state/appState';
import JobCard from './JobCard/JobCard';

const LeftBox = observer((props: ThirdBoxChildProps) => {
  const appState = useAppState();

  const [jobAmounts, setJobAmount] = useState<
    { job: string; amount: number }[]
  >([]);

  useEffect(() => {
    props.setDate(dayjs(new Date()));
  }, [props.fatherDate]);

  useEffect(() => {
    if (appState.selectedUsers.length > 0) {
      const filteredUsers = appState.selectedUsers.filter((user) => {
        const arr = user.teamViewPermissions;
        const arr2 = props.selectedKeys.map((s) => s.key);
        if (arr?.find((id) => arr2?.includes(id)) !== undefined) {
          return true;
        }
        return false;
      });

      const jobAmountsData = jobs
        .map((j) => j.job)
        .map((job) => {
          const uniqueUsers = new Set();
          filteredUsers.forEach((user) => {
            if (user.profession === job) {
              uniqueUsers.add(user._id);
            }
          });
          return { job, amount: uniqueUsers.size };
        })
        .filter((j) => j.amount > 0)
        .sort((a, b) => b.amount - a.amount);

      setJobAmount(jobAmountsData);
    }
  }, [
    JSON.stringify(appState.selectedUsers),
    props.date,
    props.selectedKeys,
    props.selectedSlots,
  ]);

  return (
    <div
      className={style['wrap']}
      style={{
        borderTop: `3px solid ${topColors[Math.floor(Math.random() * 10)]}`,
      }}
    >
      {jobAmounts.map((job) => (
        <JobCard
          job={job.job}
          amount={job.amount}
          color={jobs.find((j) => j.job === job.job)!.color}
        />
      ))}
    </div>
  );
});

export default LeftBox;
