import { computed, makeAutoObservable } from 'mobx';
import { createContext, useContext } from 'react';

import { User } from '../utils/types';
import {
  fetchSectionManagers,
  fetchDepartmentUsers,
} from '../services/apiService';

class UsersStore {
  public sectionManagers: User[] = [];
  public departmentUsers: User[] = [];

  constructor() {
    makeAutoObservable(this);
  }
  //action functions
  public async getSectionManagers(section: string) {
    const response = await fetchSectionManagers(section);
    this.sectionManagers = response;
  }
  public async getDepartmentUsers(departmentId: string) {
    const response = await fetchDepartmentUsers(departmentId);
    this.departmentUsers = response;
  }

  //computed functions
  public get getSupportOfSection() {
    return this.sectionManagers?.filter(
      (user) => user.profession === 'מקצוע 1',
    );
  }

  public get getOperatorsOfSection() {
    return this.sectionManagers?.filter(
      (user) =>
        (user.profession === 'מקצוע 2' ||
          user.profession === 'סוג 4' ||
          user.profession === 'מקצוע 3') &&
        !user.isonCall &&
        user.active,
    );
  }
}
const UsersStoreContext = createContext<UsersStore>(new UsersStore());

export const AppStateProvider = ({ children }: { children: any }) => {
  return (
    <UsersStoreContext.Provider value={new UsersStore()}>
      {children}
    </UsersStoreContext.Provider>
  );
};
export const useUsersStore = () => useContext(UsersStoreContext);
