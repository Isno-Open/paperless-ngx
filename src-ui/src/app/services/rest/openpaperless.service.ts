import { HttpClient } from '@angular/common/http'
import { Injectable, inject } from '@angular/core'
import { Observable } from 'rxjs'
import { environment } from 'src/environments/environment'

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

  run(id: string): Observable<OpenPaperlessConnector> {
    return this.http.post<OpenPaperlessConnector>(`${this.base}${id}/run/`, {})
  }

  sendCode(id: string, code: string): Observable<{ accepted: boolean }> {
    return this.http.post<{ accepted: boolean }>(`${this.base}${id}/code/`, {
      code,
    })
  }
}
