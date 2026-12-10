import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http'
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing'
import { TestBed } from '@angular/core/testing'
import { environment } from 'src/environments/environment'
import { OpenPaperlessService } from './openpaperless.service'

describe('OpenPaperlessService', () => {
  let service: OpenPaperlessService
  let http: HttpTestingController
  const base = `${environment.apiBaseUrl}openpaperless/`

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting(),
      ],
    })
    service = TestBed.inject(OpenPaperlessService)
    http = TestBed.inject(HttpTestingController)
  })

  afterEach(() => http.verify())

  it('calls the relay endpoints', () => {
    service.list().subscribe()
    http.expectOne({ method: 'GET', url: base }).flush([])
    service.setCredentials('free', { login: 'a' }).subscribe()
    expect(
      http.expectOne({ method: 'PUT', url: `${base}free/credentials/` }).request
        .body
    ).toEqual({ login: 'a' })
    service.setEnabled('free', true).subscribe()
    expect(
      http.expectOne({ method: 'PUT', url: `${base}free/enabled/` }).request
        .body
    ).toEqual({ enabled: true })
    service
      .setClassification('free', {
        correspondent: null,
        document_type: null,
        tags: [],
        storage_path: null,
        owner: 1,
        view_users: [],
        view_groups: [],
        change_users: [],
        change_groups: [],
      })
      .subscribe()
    expect(
      http.expectOne({ method: 'PUT', url: `${base}free/classification/` })
        .request.body.owner
    ).toBe(1)
    service.run('free').subscribe()
    http.expectOne({ method: 'POST', url: `${base}free/run/` })
    service.sendCode('free', '42').subscribe()
    expect(
      http.expectOne({ method: 'POST', url: `${base}free/code/` }).request.body
    ).toEqual({ code: '42' })
  })
})
