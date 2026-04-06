export interface TranslateReq {
  text: string
  from?: string
  to: string
}

export interface TranslateRes {
  text: string
  provider: string
}