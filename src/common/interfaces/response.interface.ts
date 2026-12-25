export type IBasicResponse<E = {}> = E & {
  message: string;
};

export type IDataResponse<T, E = {}> = IBasicResponse<E> & {
  data?: T;
};

export interface IResponse<T> extends IDataResponse<T> {
  success: boolean;
}
