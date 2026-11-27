export interface Activity {
  id: string;
  name: string;
  icon: string;
  custom: boolean;
}

export interface Supplier {
  id: string;
  name: string;
  emails: [string, string, string];
  phones: [string, string, string];
  city?: string;
  contactPerson?: string;
  notes?: string;
  rating?: number;
  isFavorite?: boolean;
  updatedAt?: string;
}

export type SupplierStore = Record<string, Supplier[]>;

export interface AuthStatus {
  configured: boolean;
  envControlled: boolean;
}

export interface ServerState {
  version: number;
  activities: Activity[];
  store: SupplierStore;
  auth: AuthStatus;
}

export type WorkspaceView = 'activities' | 'directory' | 'favorites' | 'exports';
