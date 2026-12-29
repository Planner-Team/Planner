import { PopulateUser } from '../utils/types';

const getUserDataForTeam = (user: PopulateUser, teamId: string | null) => {
  const activeDates = user.activeDates.filter(
    (activeDate) => activeDate.team === teamId,
  );
  const archive = user.archive.filter((arch) => arch.team === teamId);

  return {
    activeDates,
    archive: archive[0]?.state,
  };
};
export default getUserDataForTeam;
