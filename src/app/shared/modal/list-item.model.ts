export interface ListItem {
    id: string;
    name: string;
    namespace: string | null;
    clusterID: string;
    userID: string;
  }


  export interface IAthlete {
    athlete: string;
    country: string;
  }

  export interface Port {
    name: string;
    number: number;
  }
  
  export interface ServiceObject {
    id: string;
    name: string;
    namespace: string;
    ports: Port[];
  }
  