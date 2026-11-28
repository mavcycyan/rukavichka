export interface ApiResponseInterface {
  success: boolean,
  message: string
}

export interface ApiDataResponseInterface<T> extends ApiResponseInterface {
  data: T,
  all_items?: number
}

export type FormPayloadInterface = Record<string, unknown>;
