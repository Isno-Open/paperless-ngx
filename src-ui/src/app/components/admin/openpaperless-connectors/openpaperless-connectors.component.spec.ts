import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http'
import { provideHttpClientTesting } from '@angular/common/http/testing'
import { LOCALE_ID } from '@angular/core'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { By } from '@angular/platform-browser'
import { provideRouter } from '@angular/router'
import { of, throwError } from 'rxjs'
import { CorrespondentService } from 'src/app/services/rest/correspondent.service'
import { DocumentTypeService } from 'src/app/services/rest/document-type.service'
import { GroupService } from 'src/app/services/rest/group.service'
import {
  OpenPaperlessConnector,
  OpenPaperlessService,
} from 'src/app/services/rest/openpaperless.service'
import { StoragePathService } from 'src/app/services/rest/storage-path.service'
import { TagService } from 'src/app/services/rest/tag.service'
import { UserService } from 'src/app/services/rest/user.service'
import { ToastService } from 'src/app/services/toast.service'
import {
  CardState,
  OpenPaperlessConnectorsComponent,
} from './openpaperless-connectors.component'
import { TEXTS } from './openpaperless-texts'

const free: OpenPaperlessConnector = {
  id: 'free',
  name: 'Free',
  category: 'Abonnements',
  credentials: ['login', 'password'],
  configured: true,
  enabled: true,
  running: false,
  code_prompt: null,
  invoices: 78,
  last_run: { at: '2026-12-10T15:00:00Z', ok: true, message: '' },
  document_type: 'Facture',
  classification: {
    correspondent: null,
    document_type: null,
    tags: null,
    storage_path: null,
    owner: null,
    view_users: [],
    view_groups: [],
    change_users: [],
    change_groups: [],
  },
}

const results = (items: object[]) =>
  of({ count: items.length, results: items, all: [] } as any)

describe('OpenPaperlessConnectorsComponent', () => {
  let fixture: ComponentFixture<OpenPaperlessConnectorsComponent>
  let component: OpenPaperlessConnectorsComponent
  let service: OpenPaperlessService
  let toast: ToastService

  function setup(locale = 'en-US') {
    TestBed.configureTestingModule({
      imports: [OpenPaperlessConnectorsComponent],
      providers: [
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: LOCALE_ID, useValue: locale },
      ],
    })
    service = TestBed.inject(OpenPaperlessService)
    toast = TestBed.inject(ToastService)
    jest
      .spyOn(TestBed.inject(CorrespondentService), 'listAll')
      .mockReturnValue(results([{ id: 7, name: 'Free' }]))
    jest
      .spyOn(TestBed.inject(DocumentTypeService), 'listAll')
      .mockReturnValue(results([{ id: 8, name: 'Facture' }]))
    jest
      .spyOn(TestBed.inject(TagService), 'listAll')
      .mockReturnValue(results([{ id: 3, name: 'Abonnements' }]))
    jest
      .spyOn(TestBed.inject(StoragePathService), 'listAll')
      .mockReturnValue(results([{ id: 9, name: 'Factures' }]))
    jest
      .spyOn(TestBed.inject(UserService), 'listAll')
      .mockReturnValue(results([{ id: 1, username: 'olivier' }]))
    jest
      .spyOn(TestBed.inject(GroupService), 'listAll')
      .mockReturnValue(results([{ id: 5, name: 'famille' }]))
  }

  function start(list: OpenPaperlessConnector[]) {
    jest.spyOn(service, 'list').mockReturnValue(of(list))
    fixture = TestBed.createComponent(OpenPaperlessConnectorsComponent)
    component = fixture.componentInstance
    fixture.detectChanges()
  }

  afterEach(() => component?.ngOnDestroy())

  it('shows one card per connector, with its count and state', () => {
    setup()
    start([free])
    const card = fixture.debugElement.query(By.css('[data-connector="free"]'))
    expect(card.nativeElement.textContent).toContain('Free')
    expect(card.nativeElement.textContent).toContain('78')
    expect(
      card.query(By.css('[data-state]')).nativeElement.textContent
    ).toContain('Up to date')
    expect(
      card.query(By.css('[data-state]')).nativeElement.className
    ).toContain('text-bg-success')
  })

  it('speaks French in a French Paperless', () => {
    setup('fr-FR')
    start([free])
    expect(component.t).toBe(TEXTS.fr)
    expect(fixture.nativeElement.textContent).toContain('Récupérer')
    expect(fixture.nativeElement.textContent).toContain('À jour')
  })

  it('derives the state from the most urgent fact', () => {
    setup()
    start([free])
    expect(
      component.state({ ...free, code_prompt: 'Code ?', running: true })
    ).toBe(CardState.action)
    expect(component.state({ ...free, running: true })).toBe(CardState.running)
    expect(component.state({ ...free, configured: false })).toBe(
      CardState.unconfigured
    )
    expect(component.state({ ...free, enabled: false })).toBe(
      CardState.disabled
    )
    expect(component.state({ ...free, last_run: null })).toBe(CardState.idle)
    expect(
      component.state({
        ...free,
        last_run: { at: '', ok: false, message: 'x' },
      })
    ).toBe(CardState.error)
  })

  it('shows the error of a failed run', () => {
    setup()
    start([
      {
        ...free,
        last_run: {
          at: '2026-12-10T15:00:00Z',
          ok: false,
          message: 'TimeoutError: login',
        },
      },
    ])
    expect(
      fixture.debugElement.query(By.css('[data-error]')).nativeElement
        .textContent
    ).toContain('TimeoutError: login')
  })

  it('links to the documents of the connector', () => {
    setup()
    start([free])
    expect(component.documentsQuery(free)).toEqual({
      query: 'correspondent:"Free"',
    })
    const chosen = {
      ...free,
      classification: { ...free.classification, correspondent: 7 },
    }
    expect(component.documentsQuery(chosen)).toEqual({
      correspondent__id__in: '7',
    })
  })

  it('shows relay errors in the page language, not the English detail', () => {
    setup()
    jest.spyOn(service, 'list').mockReturnValue(
      throwError(() => ({
        error: {
          detail: 'OpenPaperless refused OPENPAPERLESS_API_TOKEN.',
          code: 'token_refused',
        },
      }))
    )
    fixture = TestBed.createComponent(OpenPaperlessConnectorsComponent)
    component = fixture.componentInstance
    fixture.detectChanges()
    expect(component.error()).toBe(component.t.tokenRefused)
    expect(component.error()).not.toContain('refused OPENPAPERLESS')
  })

  it('shows the service error', () => {
    setup()
    jest.spyOn(service, 'list').mockReturnValue(
      throwError(() => ({
        error: { detail: 'OpenPaperless is unreachable.' },
      }))
    )
    fixture = TestBed.createComponent(OpenPaperlessConnectorsComponent)
    component = fixture.componentInstance
    fixture.detectChanges()
    expect(fixture.nativeElement.textContent).toContain(
      'OpenPaperless is unreachable.'
    )
  })

  it('sends a trimmed security code, never an empty one', () => {
    setup()
    start([{ ...free, running: true, code_prompt: 'Code reçu par SMS ?' }])
    const send = jest
      .spyOn(service, 'sendCode')
      .mockReturnValue(of({ accepted: true }))
    jest.spyOn(toast, 'showInfo').mockImplementation(() => {})
    expect(fixture.nativeElement.textContent).toContain('Code reçu par SMS ?')
    component.codeInput['free'] = '  '
    component.sendCode(free)
    expect(send).not.toHaveBeenCalled()
    component.codeInput['free'] = ' 123456 '
    component.sendCode(free)
    expect(send).toHaveBeenCalledWith('free', '123456')
  })

  it('shows a link to validate instead of a code field', () => {
    setup()
    const prompt =
      "Validez l'accès, puis confirmez ici : https://ovh/valider?t=1"
    start([{ ...free, running: true, code_prompt: prompt }])
    const send = jest
      .spyOn(service, 'sendCode')
      .mockReturnValue(of({ accepted: true }))
    jest.spyOn(toast, 'showInfo').mockImplementation(() => {})
    expect(
      fixture.debugElement
        .query(By.css('a[target="_blank"]'))
        .nativeElement.getAttribute('href')
    ).toBe('https://ovh/valider?t=1')
    expect(fixture.debugElement.query(By.css('input[name="code"]'))).toBeNull()
    expect(component.promptText(prompt)).toBe(
      "Validez l'accès, puis confirmez ici"
    )
    component.confirm(free)
    expect(send).toHaveBeenCalledWith('free', 'ok')
  })

  it('saves credentials, enables and runs', () => {
    setup()
    start([{ ...free, configured: false, enabled: false }])
    const save = jest.spyOn(service, 'setCredentials').mockReturnValue(of(free))
    const enable = jest
      .spyOn(service, 'setEnabled')
      .mockReturnValue(of({ ...free, enabled: false }))
    const run = jest
      .spyOn(service, 'run')
      .mockReturnValue(of({ ...free, running: true }))
    jest.spyOn(toast, 'showInfo').mockImplementation(() => {})
    component.openCredentials(free)
    fixture.detectChanges()
    expect(
      fixture.debugElement.query(By.css('[data-panel="credentials"]'))
    ).not.toBeNull()
    component.credentialInput['free'] = { login: 'fbx1', password: 'x' }
    component.saveCredentials(free)
    expect(save).toHaveBeenCalledWith('free', { login: 'fbx1', password: 'x' })
    expect(component.panel()).toBeNull()
    component.setEnabled(free, false)
    expect(enable).toHaveBeenCalledWith('free', false)
    component.run(free)
    expect(run).toHaveBeenCalledWith('free')
    expect(component.connectors()[0].running).toBe(true)
  })

  it('files as the user decides: default, none or chosen tags, and permissions', () => {
    setup()
    start([free])
    const save = jest
      .spyOn(service, 'setClassification')
      .mockReturnValue(of(free))
    jest.spyOn(toast, 'showInfo').mockImplementation(() => {})
    component.openClassification(free)
    fixture.detectChanges()
    expect(component.choices().users).toEqual([{ id: 1, name: 'olivier' }])
    expect(
      fixture.debugElement.query(By.css('[data-panel="classification"]'))
    ).not.toBeNull()
    expect(component.tagsMode['free']).toBe('default')

    component.saveClassification(free)
    expect(save.mock.calls[0][1].tags).toBeNull()

    component.openClassification(free)
    component.tagsMode['free'] = 'none'
    component.saveClassification(free)
    expect(save.mock.calls[1][1].tags).toEqual([])

    component.openClassification(free)
    component.tagsMode['free'] = 'chosen'
    component.classificationInput['free'].tags = [3]
    component.classificationInput['free'].owner = 1
    component.classificationInput['free'].view_groups = [5]
    component.saveClassification(free)
    expect(save.mock.calls[2][1]).toEqual(
      expect.objectContaining({ tags: [3], owner: 1, view_groups: [5] })
    )
  })

  it('reopens the filing panel on the saved choice', () => {
    setup()
    start([{ ...free, classification: { ...free.classification, tags: [] } }])
    component.openClassification(component.connectors()[0])
    expect(component.tagsMode['free']).toBe('none')
    component.openClassification({
      ...free,
      classification: { ...free.classification, tags: [3] },
    })
    expect(component.tagsMode['free']).toBe('chosen')
  })

  it('reports failures as toasts', () => {
    setup()
    start([free])
    const err = jest.spyOn(toast, 'showError').mockImplementation(() => {})
    jest.spyOn(service, 'run').mockReturnValue(throwError(() => new Error('x')))
    jest
      .spyOn(service, 'sendCode')
      .mockReturnValue(throwError(() => new Error('x')))
    jest
      .spyOn(service, 'setCredentials')
      .mockReturnValue(throwError(() => new Error('x')))
    jest
      .spyOn(service, 'setEnabled')
      .mockReturnValue(throwError(() => new Error('x')))
    jest
      .spyOn(service, 'setClassification')
      .mockReturnValue(throwError(() => new Error('x')))
    component.run(free)
    component.codeInput['free'] = '1'
    component.sendCode(free)
    component.credentialInput['free'] = { login: 'a', password: 'b' }
    component.saveCredentials(free)
    component.setEnabled(free, true)
    component.openClassification(free)
    component.saveClassification(free)
    expect(err).toHaveBeenCalledTimes(5)
  })

  it('keeps refreshing after a failed refresh', () => {
    jest.useFakeTimers()
    setup()
    const list = jest
      .spyOn(service, 'list')
      .mockReturnValueOnce(
        throwError(() => ({
          error: { detail: 'OpenPaperless is unreachable.' },
        }))
      )
      .mockReturnValue(of([free]))
    fixture = TestBed.createComponent(OpenPaperlessConnectorsComponent)
    component = fixture.componentInstance
    fixture.detectChanges()
    expect(component.error()).toBe('OpenPaperless is unreachable.')
    jest.advanceTimersByTime(5000)
    expect(list).toHaveBeenCalledTimes(2)
    expect(component.error()).toBeNull()
    expect(component.connectors()).toEqual([free])
    component.ngOnDestroy()
    jest.useRealTimers()
  })

  it('puts the switch back when enabling fails', () => {
    setup()
    start([{ ...free, enabled: false }])
    jest.spyOn(toast, 'showError').mockImplementation(() => {})
    jest
      .spyOn(service, 'setEnabled')
      .mockReturnValue(throwError(() => new Error('x')))
    const input = document.createElement('input')
    input.type = 'checkbox'
    input.checked = true // what the browser shows after the click
    component.setEnabled({ ...free, enabled: false }, true, input)
    expect(input.checked).toBe(false)
  })

  it('keeps the filing panel usable when users or groups cannot be read', () => {
    setup()
    jest
      .spyOn(TestBed.inject(UserService), 'listAll')
      .mockReturnValue(throwError(() => ({ status: 403 })))
    jest
      .spyOn(TestBed.inject(GroupService), 'listAll')
      .mockReturnValue(throwError(() => ({ status: 403 })))
    start([free])
    component.openClassification(free)
    expect(component.choices().users).toEqual([])
    expect(component.choices().groups).toEqual([])
    expect(component.choices().tags).toEqual([{ id: 3, name: 'Abonnements' }])
  })

  it('retries the lists after a transient failure', () => {
    setup()
    const users = jest
      .spyOn(TestBed.inject(UserService), 'listAll')
      .mockReturnValueOnce(throwError(() => ({ status: 503 })))
    jest.spyOn(toast, 'showError').mockImplementation(() => {})
    start([free])
    component.openClassification(free)
    expect(component.choices()).toBeNull()
    expect(component.panel()).toBeNull()
    expect(toast.showError).toHaveBeenCalled()
    users.mockReturnValue(results([{ id: 1, username: 'olivier' }]))
    component.openClassification(free)
    expect(component.choices().users).toEqual([{ id: 1, name: 'olivier' }])
  })

  it('hides secret values', () => {
    setup()
    start([free])
    expect(component.isSecret('password')).toBe(true)
    expect(component.isSecret('application_secret')).toBe(true)
    expect(component.isSecret('login')).toBe(false)
  })
})
