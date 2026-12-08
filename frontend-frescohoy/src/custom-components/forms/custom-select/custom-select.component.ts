import {
    ChangeDetectionStrategy,
    Component,
    DestroyRef,
    EventEmitter,
    Input,
    Output,
    effect,
    inject,
    input,
    model,
    output,
} from '@angular/core';
import {
    FormControl,
    ReactiveFormsModule,
} from '@angular/forms';
import {
    FormValueControl,
} from '@angular/forms/signals';
import {
    takeUntilDestroyed,
} from '@angular/core/rxjs-interop';
import {
    MatOptionModule,
} from '@angular/material/core';
import {
    MatFormFieldModule,
} from '@angular/material/form-field';
import {
    MatIconModule,
} from '@angular/material/icon';
import {
    MatInputModule,
} from '@angular/material/input';
import {
    MatSelectChange,
    MatSelectModule,
} from '@angular/material/select';
import {
    distinctUntilChanged,
} from 'rxjs';
import {
    CustomSelectOption,
    CustomSelectValue,
} from '@/app/core/utils/index.type';
import {
    SearchCustomComponent,
} from '@/custom-components/forms/search-custom/search-custom.component';

@Component({
    selector: 'app-custom-select',
    standalone: true,
    templateUrl: './custom-select.component.html',
    styleUrl: './custom-select.component.scss',
    imports: [
        ReactiveFormsModule,
        MatSelectModule,
        MatIconModule,
        MatFormFieldModule,
        MatInputModule,
        MatOptionModule,
        SearchCustomComponent,
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CustomSelectComponent implements FormValueControl<CustomSelectValue> {
    private readonly _destroyRef = inject(DestroyRef);
    private readonly _signalControl = new FormControl<CustomSelectValue>('', {nonNullable: true});
    private _legacyControl: FormControl<CustomSelectValue> | null = null;
    private _options: CustomSelectOption[] = [];

    readonly value = model<CustomSelectValue>('');
    readonly disabled = input<boolean>(false);
    readonly invalid = input<boolean>(false);
    readonly touched = input<boolean>(false);
    readonly required = input<boolean>(false);
    readonly touch = output<void>();

    @Input()
    set control(control: FormControl<CustomSelectValue> | null | undefined) {
        this._legacyControl = control ?? null;
        if (this._legacyControl) return;
        const value = this.value();
        if (value === '' || value === null || value === undefined) {
            this._signalControl.reset('', {emitEvent: false});
            return;
        }
        if (this._signalControl.value !== value) {
            this._signalControl.setValue(value, {emitEvent: false});
        }
    }

    get control(): FormControl<CustomSelectValue> | null {
        return this._legacyControl;
    }

    @Input()
    label = '';

    @Input()
    icon = '';

    @Input()
    placeholder = 'Buscar';

    @Input()
    searchable = true;

    @Input()
    emptyLabel = '';

    @Input()
    emptyValue: CustomSelectValue = '';

    @Input()
    loading = false;

    @Output()
    readonly selectionChange = new EventEmitter<CustomSelectValue>();

    @Output()
    readonly searchChange = new EventEmitter<string>();

    readonly searchControl = new FormControl<string>('', {nonNullable: true});
    filteredOptions: CustomSelectOption[] = [];

    protected get activeControl(): FormControl<CustomSelectValue> {
        return this._legacyControl ?? this._signalControl;
    }

    private readonly _synchronizeSignalValue = effect(() => {
        const value = this.value();
        if (this._legacyControl) return;
        if (value === '' || value === null || value === undefined) {
            this._signalControl.reset('', {emitEvent: false});
            this._signalControl.markAsPristine();
            this._signalControl.markAsUntouched();
            this._signalControl.updateValueAndValidity({emitEvent: false});
            return;
        }
        if (this._signalControl.value !== value) {
            this._signalControl.setValue(value, {emitEvent: false});
        }
    });

    constructor() {
        this.searchControl.valueChanges
            .pipe(
                distinctUntilChanged(),
                takeUntilDestroyed(this._destroyRef),
            )
            .subscribe((searchValue: string) => {
                this.applySearch(searchValue);
            });
    }

    @Input()
    set options(options: CustomSelectOption[] | null | undefined) {
        this._options = options ?? [];
        this.filterOptions(this.searchControl.value);
    }

    get options(): CustomSelectOption[] {
        return this._options;
    }

    protected onSelectionChange(event: MatSelectChange): void {
        const selectedValue = event.value as CustomSelectValue;

        if (!this._legacyControl) {
            this.value.set(selectedValue);
        }

        this.selectionChange.emit(selectedValue);
    }

    protected onOpenedChange(opened: boolean): void {
        if (opened) {
            return;
        }

        this.searchControl.setValue('', {emitEvent: false});
        this.resetFilteredOptions();

        if (this._legacyControl) {
            this._legacyControl.markAsTouched();
        } else {
            this.touch.emit();
        }
    }

    private applySearch(value: string): void {
        const searchValue = value.trim();

        this.searchChange.emit(searchValue);
        this.filterOptions(searchValue);
    }

    private filterOptions(value: string): void {
        const searchValue = value.trim();

        if (!searchValue) {
            this.resetFilteredOptions();
            return;
        }

        const normalizedSearch = this.normalizeValue(searchValue);

        this.filteredOptions = this.options.filter((option: CustomSelectOption) =>
            this.normalizeValue(option.label).includes(normalizedSearch),
        );
    }

    private resetFilteredOptions(): void {
        this.filteredOptions = [...this.options];
    }

    private normalizeValue(value: string): string {
        return value
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase();
    }
}