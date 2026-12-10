export interface ApiErrorDetail {
  field?: string;
  message: string;
}

export interface ApiError {
  status: number;
  message: string;
  errors?: ApiErrorDetail[];
  isNetworkError?: boolean;
  isTimeout?: boolean;
  isCanceled?: boolean;
}

export interface ApiMessageResponse {
  success: true;
  message: string;
}

export interface Pagination {
  totalRecords: number;
  totalPages: number;
  currentPage: number;
  pageSize: number;
}
