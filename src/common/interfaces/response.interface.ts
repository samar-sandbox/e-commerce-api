export type IDataResponse<T, E = {}> = E & {
  message: string;
  data?: T;
};

export interface IResponse<T> extends IDataResponse<T> {
  success: boolean;
}
