import { CommonModule } from '@angular/common'
import { HttpStatusCode } from '@angular/common/http'
import {
  Component,
  LOCALE_ID,
  OnDestroy,
  OnInit,
  inject,
  signal,
} from '@angular/core'
import { FormsModule } from '@angular/forms'
import { RouterModule } from '@angular/router'
import {
  EMPTY,
  Observable,
  Subject,
  catchError,
  forkJoin,
  interval,
  map,
  of,
  startWith,
  switchMap,
  takeUntil,
  throwError,
} from 'rxjs'
import { Results } from 'src/app/data/results'
import { CorrespondentService } from 'src/app/services/rest/correspondent.service'
import { DocumentTypeService } from 'src/app/services/rest/document-type.service'
import { GroupService } from 'src/app/services/rest/group.service'
import {
  OpenPaperlessClassification,
  OpenPaperlessConnector,
  OpenPaperlessService,
} from 'src/app/services/rest/openpaperless.service'
import { StoragePathService } from 'src/app/services/rest/storage-path.service'
import { TagService } from 'src/app/services/rest/tag.service'
import { UserService } from 'src/app/services/rest/user.service'
import { ToastService } from 'src/app/services/toast.service'
import { PageHeaderComponent } from '../../common/page-header/page-header.component'
import { TEXTS, Texts } from './openpaperless-texts'

/** Refresh period while the page is open: a running connector may ask for an action. */
const REFRESH_MS = 5000

/** Why the relay could not answer: the codes of openpaperless_connectors.views.RelayError. */
export enum RelayError {
  notConfigured = 'not_configured',
  unreachable = 'unreachable',
  tokenRefused = 'token_refused',
}

/** What a card shows at a glance, from the most to the least urgent. */
export enum CardState {
  action = 'action',
  running = 'running',
  error = 'error',
  ok = 'ok',
  idle = 'idle',
  unconfigured = 'unconfigured',
  disabled = 'disabled',
}

/** The keys of Texts that hold a plain sentence. */
type Sentence = {
  [K in keyof Texts]: Texts[K] extends string ? K : never
}[keyof Texts]

/** The page's own text for each relay error, in the user's language. */
export const RELAY_TEXT: Record<RelayError, Sentence> = {
  [RelayError.notConfigured]: 'notConfigured',
  [RelayError.unreachable]: 'unreachable',
  [RelayError.tokenRefused]: 'tokenRefused',
}

export const STATE_CLASS: Record<CardState, string> = {
  [CardState.action]: 'text-bg-warning',
  [CardState.running]: 'text-bg-info',
  [CardState.error]: 'text-bg-danger',
  [CardState.ok]: 'text-bg-success',
  [CardState.idle]: 'text-bg-secondary',
  [CardState.unconfigured]: 'text-bg-light border',
  [CardState.disabled]: 'text-bg-light border',
}

/** Choices offered in the classification form, read from Paperless itself. */
export interface Choices {
  correspondents: { id: number; name: string }[]
  documentTypes: { id: number; name: string }[]
  tags: { id: number; name: string }[]
  storagePaths: { id: number; name: string }[]
  users: { id: number; name: string }[]
  groups: { id: number; name: string }[]
}

const EMPTY_CLASSIFICATION: OpenPaperlessClassification = {
  correspondent: null,
  document_type: null,
  tags: null,
  storage_path: null,
  owner: null,
  view_users: [],
  view_groups: [],
  change_users: [],
  change_groups: [],
}

@Component({
  selector: 'pngx-openpaperless-connectors',
  templateUrl: './openpaperless-connectors.component.html',
  imports: [PageHeaderComponent, CommonModule, FormsModule, RouterModule],
})
export class OpenPaperlessConnectorsComponent implements OnInit, OnDestroy {
  private service = inject(OpenPaperlessService)
  private toastService = inject(ToastService)
  private correspondentService = inject(CorrespondentService)
  private documentTypeService = inject(DocumentTypeService)
  private tagService = inject(TagService)
  private storagePathService = inject(StoragePathService)
  private userService = inject(UserService)
  private groupService = inject(GroupService)
  private unsubscribe = new Subject<void>()

  readonly t: Texts = inject(LOCALE_ID).startsWith('fr') ? TEXTS.fr : TEXTS.en
  readonly stateClass = STATE_CLASS
  readonly connectors = signal<OpenPaperlessConnector[]>([])
  readonly error = signal<string | null>(null)
  readonly loading = signal<boolean>(true)
  /** Which panel is open, as `<connector id>:credentials` or `<connector id>:classification`. */
  readonly panel = signal<string | null>(null)
  readonly choices = signal<Choices | null>(null)

  credentialInput: Record<string, Record<string, string>> = {}
  classificationInput: Record<string, OpenPaperlessClassification> = {}
  /** The tags field has three meanings: default (null), none ([]) or a chosen list. */
  tagsMode: Record<string, 'default' | 'none' | 'chosen'> = {}
  codeInput: Record<string, string> = {}

  ngOnInit(): void {
    // An error on one refresh must not stop the next ones: the service may be restarting.
    interval(REFRESH_MS)
      .pipe(
        startWith(0),
        switchMap(() =>
          this.service.list().pipe(
            catchError((e) => {
              this.error.set(this.relayMessage(e))
              this.loading.set(false)
              return EMPTY
            })
          )
        ),
        takeUntil(this.unsubscribe)
      )
      .subscribe((list) => {
        this.connectors.set(list)
        this.error.set(null)
        this.loading.set(false)
      })
  }

  ngOnDestroy(): void {
    this.unsubscribe.next()
    this.unsubscribe.complete()
  }

  state(c: OpenPaperlessConnector): CardState {
    if (c.code_prompt) return CardState.action
    if (c.running) return CardState.running
    if (!c.configured) return CardState.unconfigured
    if (!c.enabled) return CardState.disabled
    if (!c.last_run) return CardState.idle
    return c.last_run.ok ? CardState.ok : CardState.error
  }

  /** Link to this connector's documents in the document list. */
  documentsQuery(c: OpenPaperlessConnector): Record<string, string> {
    return c.classification.correspondent
      ? { correspondent__id__in: String(c.classification.correspondent) }
      : { query: `correspondent:"${c.name}"` }
  }

  /** A prompt that carries a link asks the user to validate something, not to type a code. */
  promptLink(prompt: string | null): string | null {
    return prompt?.match(/https?:\/\/\S+/)?.[0] ?? null
  }

  promptText(prompt: string): string {
    const link = this.promptLink(prompt)
    return link ? prompt.replace(link, '').replace(/[\s:]+$/, '') : prompt
  }

  isOpen(c: OpenPaperlessConnector, kind: string): boolean {
    return this.panel() === `${c.id}:${kind}`
  }

  openCredentials(c: OpenPaperlessConnector): void {
    this.credentialInput[c.id] = Object.fromEntries(
      c.credentials.map((k) => [k, ''])
    )
    this.toggle(`${c.id}:credentials`)
  }

  openClassification(c: OpenPaperlessConnector): void {
    const current = { ...EMPTY_CLASSIFICATION, ...c.classification }
    this.classificationInput[c.id] = current
    this.tagsMode[c.id] =
      current.tags === null
        ? 'default'
        : current.tags.length
          ? 'chosen'
          : 'none'
    this.toggle(`${c.id}:classification`)
    // After the toggle: a failed load closes the panel it was opened for.
    if (!this.choices()) this.loadChoices()
  }

  /** The relay's error in the user's language; a service answer without code, as it came. */
  private relayMessage(e: {
    error?: { code?: string; detail?: string }
  }): string {
    const relay = Object.values(RelayError).find((r) => r === e.error?.code)
    return relay
      ? this.t[RELAY_TEXT[relay]]
      : (e.error?.detail ?? this.t.unreachable)
  }

  private toggle(key: string): void {
    this.panel.set(this.panel() === key ? null : key)
  }

  private loadChoices(): void {
    const names = <T extends { id?: number; name?: string }>(r: Results<T>) =>
      r.results.map((o) => ({ id: o.id, name: o.name ?? String(o.id) }))
    // Each list on its own: a staff user may lack the right to read users or groups; the
    // other fields must stay editable, with that list simply empty. Any other error (network,
    // service restarting) is not cached: the lists stay unread and reopening retries.
    const orEmpty = (list: Observable<{ id: number; name: string }[]>) =>
      list.pipe(
        catchError((e) =>
          e?.status === HttpStatusCode.Forbidden
            ? of([] as { id: number; name: string }[])
            : throwError(() => e)
        )
      )
    forkJoin({
      correspondents: orEmpty(
        this.correspondentService.listAll().pipe(map(names))
      ),
      documentTypes: orEmpty(
        this.documentTypeService.listAll().pipe(map(names))
      ),
      tags: orEmpty(this.tagService.listAll().pipe(map(names))),
      storagePaths: orEmpty(this.storagePathService.listAll().pipe(map(names))),
      users: orEmpty(
        this.userService
          .listAll()
          .pipe(
            map((r) => r.results.map((u) => ({ id: u.id, name: u.username })))
          )
      ),
      groups: orEmpty(this.groupService.listAll().pipe(map(names))),
    }).subscribe({
      next: (choices) => this.choices.set(choices),
      error: (e) => {
        this.panel.set(null)
        this.toastService.showError(this.t.choicesFailed, e)
      },
    })
  }

  saveCredentials(c: OpenPaperlessConnector): void {
    this.service.setCredentials(c.id, this.credentialInput[c.id]).subscribe({
      next: (updated) => {
        this.replace(updated)
        this.panel.set(null)
        this.toastService.showInfo(`${this.t.credentialsSaved} ${c.name}.`)
      },
      error: (e) => this.toastService.showError(this.t.saveFailed, e),
    })
  }

  saveClassification(c: OpenPaperlessConnector): void {
    const input = { ...this.classificationInput[c.id] }
    const mode = this.tagsMode[c.id]
    input.tags = mode === 'default' ? null : mode === 'none' ? [] : input.tags
    this.service.setClassification(c.id, input).subscribe({
      next: (updated) => {
        this.replace(updated)
        this.panel.set(null)
        this.toastService.showInfo(`${this.t.classificationSaved} ${c.name}.`)
      },
      error: (e) => this.toastService.showError(this.t.saveFailed, e),
    })
  }

  setEnabled(
    c: OpenPaperlessConnector,
    enabled: boolean,
    input?: HTMLInputElement
  ): void {
    this.service.setEnabled(c.id, enabled).subscribe({
      next: (updated) => this.replace(updated),
      error: (e) => {
        // The browser already flipped the switch; the model did not change, so Angular will
        // not repaint it: put it back by hand.
        if (input) input.checked = c.enabled
        this.toastService.showError(this.t.saveFailed, e)
      },
    })
  }

  run(c: OpenPaperlessConnector): void {
    this.service.run(c.id).subscribe({
      next: (updated) => this.replace(updated),
      error: (e) => this.toastService.showError(this.t.runFailed, e),
    })
  }

  confirm(c: OpenPaperlessConnector): void {
    this.codeInput[c.id] = 'ok'
    this.sendCode(c)
  }

  sendCode(c: OpenPaperlessConnector): void {
    const code = (this.codeInput[c.id] ?? '').trim()
    if (!code) return
    this.service.sendCode(c.id, code).subscribe({
      next: () => {
        this.codeInput[c.id] = ''
        this.toastService.showInfo(`${this.t.codeSent} ${c.name}.`)
      },
      error: (e) => this.toastService.showError(this.t.codeRefused, e),
    })
  }

  isSecret(key: string): boolean {
    return key.includes('password') || key.includes('secret')
  }

  private replace(updated: OpenPaperlessConnector): void {
    this.connectors.update((list) =>
      list.map((c) => (c.id === updated.id ? updated : c))
    )
  }
}
