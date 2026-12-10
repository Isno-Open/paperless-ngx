import { HttpClient } from '@angular/common/http'
import { Injectable, inject } from '@angular/core'
import { Observable } from 'rxjs'
import { environment } from 'src/environments/environment'

/** How a connector files its documents; null keeps the connector's default. */
export interface OpenPaperlessClassification {
  correspondent: number | null
  document_type: number | null
  tags: number[] | null
  storage_path: number | null
  owner: number | null
  view_users: number[]
  view_groups: number[]
  change_users: number[]
  change_groups: number[]
}

/** One connector as described by the OpenPaperless service. */
export interface OpenPaperlessConnector {
  id: string
  name: string
  category: string
  credentials: string[]
  configured: boolean
  enabled: boolean
  running: boolean
  code_prompt: string | null
  invoices: number
  last_run: { at: string; ok: boolean; message: string } | null
  document_type: string
  classification: OpenPaperlessClassification
}

@Injectable({
  providedIn: 'root',
})
export class OpenPaperlessService {
  private http = inject(HttpClient)
  private base = `${environment.apiBaseUrl}openpaperless/`

  list(): Observable<OpenPaperlessConnector[]> {
    return this.http.get<OpenPaperlessConnector[]>(this.base)
  }

  setCredentials(
    id: string,
    values: Record<string, string>
  ): Observable<OpenPaperlessConnector> {
    return this.http.put<OpenPaperlessConnector>(
      `${this.base}${id}/credentials/`,
      values
    )
  }

  setEnabled(id: string, enabled: boolean): Observable<OpenPaperlessConnector> {
    return this.http.put<OpenPaperlessConnector>(`${this.base}${id}/enabled/`, {
      enabled,
    })
  }

  setClassification(
    id: string,
    classification: OpenPaperlessClassification
  ): Observable<OpenPaperlessConnector> {
    return this.http.put<OpenPaperlessConnector>(
      `${this.base}${id}/classification/`,
      classification
    )
  }

  run(id: string): Observable<OpenPaperlessConnector> {
    return this.http.post<OpenPaperlessConnector>(`${this.base}${id}/run/`, {})
  }

  sendCode(id: string, code: string): Observable<{ accepted: boolean }> {
    return this.http.post<{ accepted: boolean }>(`${this.base}${id}/code/`, {
      code,
    })
  }
}
