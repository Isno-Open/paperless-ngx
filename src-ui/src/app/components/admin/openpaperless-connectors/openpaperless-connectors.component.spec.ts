import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http'
import { provideHttpClientTesting } from '@angular/common/http/testing'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { By } from '@angular/platform-browser'
import { of, throwError } from 'rxjs'
import {
  OpenPaperlessConnector,
  OpenPaperlessService,
} from 'src/app/services/rest/openpaperless.service'
import { ToastService } from 'src/app/services/toast.service'
import { OpenPaperlessConnectorsComponent } from './openpaperless-connectors.component'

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
}

describe('OpenPaperlessConnectorsComponent', () => {
  let fixture: ComponentFixture<OpenPaperlessConnectorsComponent>
  let component: OpenPaperlessConnectorsComponent
  let service: OpenPaperlessService
  let toast: ToastService

  function start(list: OpenPaperlessConnector[]) {
    jest.spyOn(service, 'list').mockReturnValue(of(list))
    fixture = TestBed.createComponent(OpenPaperlessConnectorsComponent)
    component = fixture.componentInstance
    fixture.detectChanges()
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [OpenPaperlessConnectorsComponent],
      providers: [
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting(),
      ],
    })
    service = TestBed.inject(OpenPaperlessService)
    toast = TestBed.inject(ToastService)
  })

  afterEach(() => component?.ngOnDestroy())

  it('lists connectors with their invoice count', () => {
    start([free])
    const row = fixture.debugElement.query(By.css('[data-connector="free"]'))
    expect(row.nativeElement.textContent).toContain('Free')
    expect(row.nativeElement.textContent).toContain('78 invoices')
  })

  it('shows the service error', () => {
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

  it('sends a security code when one is asked', () => {
    start([{ ...free, running: true, code_prompt: 'Code reçu par SMS ?' }])
    const send = jest
      .spyOn(service, 'sendCode')
      .mockReturnValue(of({ accepted: true }))
    jest.spyOn(toast, 'showInfo').mockImplementation(() => {})
    expect(fixture.nativeElement.textContent).toContain('Code reçu par SMS ?')
    component.codeInput['free'] = ' 123456 '
    component.sendCode(free)
    expect(send).toHaveBeenCalledWith('free', '123456')
    expect(component.codeInput['free']).toBe('')
  })

  it('shows a link to validate instead of a code field', () => {
    const prompt =
      "Validez l'accès, puis confirmez ici : https://ovh/valider?t=1"
    start([{ ...free, running: true, code_prompt: prompt }])
    const send = jest
      .spyOn(service, 'sendCode')
      .mockReturnValue(of({ accepted: true }))
    jest.spyOn(toast, 'showInfo').mockImplementation(() => {})
    const link = fixture.debugElement.query(By.css('a[target="_blank"]'))
    expect(link.nativeElement.getAttribute('href')).toBe(
      'https://ovh/valider?t=1'
    )
    expect(fixture.debugElement.query(By.css('input[name="code"]'))).toBeNull()
    expect(component.promptText(prompt)).toBe(
      "Validez l'accès, puis confirmez ici"
    )
    component.confirm(free)
    expect(send).toHaveBeenCalledWith('free', 'ok')
  })

  it('does not send an empty code', () => {
    start([free])
    const send = jest.spyOn(service, 'sendCode')
    component.codeInput['free'] = '  '
    component.sendCode(free)
    expect(send).not.toHaveBeenCalled()
  })

  it('saves credentials, toggles and runs', () => {
    start([{ ...free, configured: false, enabled: false }])
    const save = jest.spyOn(service, 'setCredentials').mockReturnValue(of(free))
    const enable = jest
      .spyOn(service, 'setEnabled')
      .mockReturnValue(of({ ...free, enabled: false }))
    const run = jest
      .spyOn(service, 'run')
      .mockReturnValue(of({ ...free, running: true }))
    jest.spyOn(toast, 'showInfo').mockImplementation(() => {})
    component.edit(free)
    expect(component.editing()).toBe('free')
    component.credentialInput['free'] = { login: 'fbx1', password: 'x' }
    component.saveCredentials(free)
    expect(save).toHaveBeenCalledWith('free', { login: 'fbx1', password: 'x' })
    expect(component.connectors()[0].configured).toBe(true)
    expect(component.editing()).toBeNull()
    component.toggle(free, false)
    expect(enable).toHaveBeenCalledWith('free', false)
    component.run(free)
    expect(run).toHaveBeenCalledWith('free')
    expect(component.connectors()[0].running).toBe(true)
  })

  it('reports failures as toasts', () => {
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
    component.run(free)
    component.codeInput['free'] = '1'
    component.sendCode(free)
    component.credentialInput['free'] = { login: 'a', password: 'b' }
    component.saveCredentials(free)
    component.toggle(free, true)
    expect(err).toHaveBeenCalledTimes(4)
  })

  it('hides secret values', () => {
    start([free])
    expect(component.isSecret('password')).toBe(true)
    expect(component.isSecret('login')).toBe(false)
  })
})
