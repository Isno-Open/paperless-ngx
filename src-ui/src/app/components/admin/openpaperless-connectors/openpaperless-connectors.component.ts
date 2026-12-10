import { CommonModule } from '@angular/common'
import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core'
import { FormsModule } from '@angular/forms'
import { Subject, interval, startWith, switchMap, takeUntil } from 'rxjs'
import {
  OpenPaperlessConnector,
  OpenPaperlessService,
} from 'src/app/services/rest/openpaperless.service'
import { ToastService } from 'src/app/services/toast.service'
import { PageHeaderComponent } from '../../common/page-header/page-header.component'

/** Refresh period while the page is open: a running connector may ask for a code. */
const REFRESH_MS = 5000

@Component({
  selector: 'pngx-openpaperless-connectors',
  templateUrl: './openpaperless-connectors.component.html',
  imports: [PageHeaderComponent, CommonModule, FormsModule],
})
export class OpenPaperlessConnectorsComponent implements OnInit, OnDestroy {
  private service = inject(OpenPaperlessService)
  private toastService = inject(ToastService)
  private unsubscribe = new Subject<void>()

  readonly connectors = signal<OpenPaperlessConnector[]>([])
  readonly error = signal<string | null>(null)
  readonly loading = signal<boolean>(true)
  readonly editing = signal<string | null>(null)

  /** Values typed in the credentials form, per connector then per key. */
  credentialInput: Record<string, Record<string, string>> = {}
  codeInput: Record<string, string> = {}

  ngOnInit(): void {
    interval(REFRESH_MS)
      .pipe(
        startWith(0),
        switchMap(() => this.service.list()),
        takeUntil(this.unsubscribe)
      )
      .subscribe({
        next: (list) => {
          this.connectors.set(list)
          this.error.set(null)
          this.loading.set(false)
        },
        error: (e) => {
          this.error.set(
            e.error?.detail ?? $localize`OpenPaperless is unreachable.`
          )
          this.loading.set(false)
        },
      })
  }

  ngOnDestroy(): void {
    this.unsubscribe.next()
    this.unsubscribe.complete()
  }

  /** A prompt that carries a link asks the user to validate something, not to type a code. */
  promptLink(prompt: string | null): string | null {
    return prompt?.match(/https?:\/\/\S+/)?.[0] ?? null
  }

  promptText(prompt: string): string {
    const link = this.promptLink(prompt)
    return link ? prompt.replace(link, '').replace(/[\s:]+$/, '') : prompt
  }

  confirm(c: OpenPaperlessConnector): void {
    this.codeInput[c.id] = 'ok'
    this.sendCode(c)
  }

  isSecret(key: string): boolean {
    return key.includes('password') || key.includes('secret')
  }

  edit(c: OpenPaperlessConnector): void {
    this.credentialInput[c.id] = Object.fromEntries(
      c.credentials.map((k) => [k, ''])
    )
    this.editing.set(this.editing() === c.id ? null : c.id)
  }

  saveCredentials(c: OpenPaperlessConnector): void {
    this.service.setCredentials(c.id, this.credentialInput[c.id]).subscribe({
      next: (updated) => {
        this.replace(updated)
        this.editing.set(null)
        this.toastService.showInfo($localize`Credentials saved for ${c.name}.`)
      },
      error: (e) =>
        this.toastService.showError($localize`Could not save credentials.`, e),
    })
  }

  toggle(c: OpenPaperlessConnector, enabled: boolean): void {
    this.service.setEnabled(c.id, enabled).subscribe({
      next: (updated) => this.replace(updated),
      error: (e) =>
        this.toastService.showError(
          $localize`Could not change the connector.`,
          e
        ),
    })
  }

  run(c: OpenPaperlessConnector): void {
    this.service.run(c.id).subscribe({
      next: (updated) => this.replace(updated),
      error: (e) =>
        this.toastService.showError($localize`Could not start ${c.name}.`, e),
    })
  }

  sendCode(c: OpenPaperlessConnector): void {
    const code = (this.codeInput[c.id] ?? '').trim()
    if (!code) return
    this.service.sendCode(c.id, code).subscribe({
      next: () => {
        this.codeInput[c.id] = ''
        this.toastService.showInfo($localize`Code sent to ${c.name}.`)
      },
      error: (e) =>
        this.toastService.showError($localize`The code was not accepted.`, e),
    })
  }

  private replace(updated: OpenPaperlessConnector): void {
    this.connectors.update((list) =>
      list.map((c) => (c.id === updated.id ? updated : c))
    )
  }
}
