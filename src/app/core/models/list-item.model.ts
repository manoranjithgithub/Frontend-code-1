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
  
  export interface FormField {
    key: string;
    help: string;
    type: string; 
    label: string;
    children: any; 
    depends_on: string | null;
    default_value: any;
    value: string;
  }
  
  export interface DeploymentOptions {
    name: string;
    color: string;
    icon: string;
    value:string;
  }