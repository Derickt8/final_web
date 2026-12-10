import {
    ChangeDetectionStrategy,
    Component,
    DestroyRef,
    ElementRef,
    HostListener,
    computed,
    effect,
    inject,
    input,
    model,
    output,
    signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import type { FormControl } from '@angular/forms';
import { FormControl as NgFormControl, ReactiveFormsModule } from '@angular/forms';
import type { FormValueControl, ValidationError } from '@angular/forms/signals';
import { MatIconModule } from '@angular/material/icon';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import type {
    CustomSelectOption,
    CustomSelectValue,
} from '@/app/core/utils/index.type';

@Component({
    selector: 'app-custom-select',
    standalone: true,
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [ReactiveFormsModule, MatIconModule],
    templateUrl: './custom-select.component.html',
})
export class CustomSelectComponent
    implements FormValueControl<CustomSelectValue>
{
    private readonly _elementRef = inject(ElementRef<HTMLElement>);
    private readonly _destroyRef = inject(DestroyRef);

    readonly value = model<CustomSelectValue>('');
    readonly touched = model<boolean>(false);
    readonly disabled = input<boolean>(false);
    readonly invalid = input<boolean>(false);
    readonly required = input<boolean>(false);
    readonly errors = input<readonly ValidationError.WithOptionalFieldTree[]>(
        [],
    );

    readonly control = input<FormControl<CustomSelectValue> | null>(null);
    readonly options = input<CustomSelectOption[]>([]);
    readonly label = input<string>('');
    readonly placeholder = input<string>('Selecciona una opción');
    readonly emptyLabel = input<string>('');
    readonly emptyValue = input<CustomSelectValue>('');
    readonly searchable = input<boolean>(false);
    readonly searchPlaceholder = input<string>('Buscar (mín. 3 caracteres)...');
    readonly selectId = input<string>('');

    readonly searchChange = output<string>();
    readonly selectionChange = output<CustomSelectValue>();

    protected readonly isOpen = signal(false);
    protected readonly searchTerm = signal('');
    protected readonly controlValue = signal<CustomSelectValue>('');
    protected readonly controlDisabled = signal(false);
    protected readonly searchInputControl = new NgFormControl<string>('', {
        nonNullable: true,
    });

    protected readonly currentValue = computed(() =>
        this.control() ? this.controlValue() : this.value(),
    );

    protected readonly isDisabled = computed(
        () => this.disabled() || this.controlDisabled(),
    );

    protected readonly hasErrorState = computed(
        () => this.invalid() && this.touched(),
    );

    protected readonly firstErrorMessage = computed(() => {
        const list = this.errors();
        if (list.length === 0) {
            return '';
        }
        return list[0].message ?? '';
    });

    protected readonly selectedLabel = computed(() => {
        const current = this.currentValue();
        if (this.emptyLabel() && current === this.emptyValue()) {
            return this.emptyLabel();
        }
        const match = this.options().find((opt) => opt.value === current);
        return match ? match.label : '';
    });

    protected readonly filteredOptions = computed(() => {
        const term = this.searchTerm().trim().toLowerCase();
        const list = this.options();
        if (!term) {
            return list;
        }
        return list.filter((opt) => opt.label.toLowerCase().includes(term));
    });

    constructor() {
        this.searchInputControl.valueChanges
            .pipe(
                debounceTime(300),
                distinctUntilChanged(),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe((rawTerm) => {
                const term = rawTerm.trim();
                this.searchTerm.set(term);
                if (term.length >= 3 || term.length === 0) {
                    this.searchChange.emit(term);
                }
            });

        effect((onCleanup) => {
            const ctrl = this.control();
            if (!ctrl) {
                return;
            }
            this.controlValue.set(ctrl.value);
            this.controlDisabled.set(ctrl.disabled);
            const valueSub = ctrl.valueChanges.subscribe((val) => {
                this.controlValue.set(val);
            });
            const statusSub = ctrl.statusChanges.subscribe(() => {
                this.controlDisabled.set(ctrl.disabled);
            });
            onCleanup(() => {
                valueSub.unsubscribe();
                statusSub.unsubscribe();
            });
        });
    }

    @HostListener('document:click', ['$event'])
    protected onDocumentClick(event: MouseEvent): void {
        if (!this.isOpen()) {
            return;
        }
        const target = event.target as Node | null;
        if (target && !this._elementRef.nativeElement.contains(target)) {
            this.closeDropdown();
        }
    }

    @HostListener('document:keydown.escape')
    protected onEscapeKey(): void {
        if (this.isOpen()) {
            this.closeDropdown();
        }
    }

    protected toggleDropdown(): void {
        if (this.isDisabled()) {
            return;
        }
        if (this.isOpen()) {
            this.closeDropdown();
        } else {
            this.isOpen.set(true);
        }
    }

    protected selectOption(nextValue: CustomSelectValue): void {
        const ctrl = this.control();
        if (ctrl) {
            ctrl.setValue(nextValue);
            ctrl.markAsDirty();
            ctrl.markAsTouched();
        } else {
            this.value.set(nextValue);
        }
        this.touched.set(true);
        this.selectionChange.emit(nextValue);
        this.closeDropdown();
    }

    private closeDropdown(): void {
        this.isOpen.set(false);
        this.touched.set(true);
        const ctrl = this.control();
        if (ctrl) {
            ctrl.markAsTouched();
        }
        if (this.searchInputControl.value !== '') {
            this.searchInputControl.setValue('');
            this.searchTerm.set('');
            this.searchChange.emit('');
        }
    }
}
