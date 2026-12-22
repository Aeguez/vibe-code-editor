import "@angular/compiler";
import {
  Component,
  provideZonelessChangeDetection,
  signal,
} from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
import "./styles.css";

@Component({
  selector: "app-root",
  standalone: true,
  template: `
    <main>
      <h1>Angular playground</h1>
      <p>Edit src/main.ts to get started.</p>
      <button (click)="increment()">Count · {{ count() }}</button>
    </main>
  `,
})
class AppComponent {
  readonly count = signal(0);
  increment() {
    this.count.update((value) => value + 1);
  }
}

bootstrapApplication(AppComponent, {
  providers: [provideZonelessChangeDetection()],
}).catch(console.error);
