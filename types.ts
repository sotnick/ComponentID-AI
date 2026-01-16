
export interface ComponentIdentification {
  id: string;
  timestamp: number;
  marking: string;
  packageType: string;
  image?: string;
  result?: {
    partNumber: string;
    manufacturer: string;
    category: string;
    description: string;
    specifications: Record<string, string>;
    datasheetUrl: string;
    sources: Array<{ title: string; uri: string }>;
  };
  status: 'idle' | 'loading' | 'success' | 'error';
  error?: string;
}

export interface SearchParams {
  marking: string;
  packageType: string;
  image?: string;
}
