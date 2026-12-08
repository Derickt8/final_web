import { CommonModule } from '@angular/common';
import {
    AfterViewInit,
    ChangeDetectionStrategy,
    Component,
    ElementRef,
    OnDestroy,
    ViewEncapsulation,
    computed,
    effect,
    input,
    model,
    output,
    signal,
    viewChild,
} from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { Editor } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import TextAlign from '@tiptap/extension-text-align';
import Placeholder from '@tiptap/extension-placeholder';
import CharacterCount from '@tiptap/extension-character-count';

type TextAlignment =
    | 'left'
    | 'center'
    | 'right'
    | 'justify';

@Component({
    selector: 'app-rich-text-editor-custom',
    standalone: true,
    imports: [
        CommonModule,
        MatIconModule,
    ],
    templateUrl: './rich-text-editor-custom.html',
    styleUrl: './rich-text-editor-custom.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
})
export class RichTextEditorCustomComponent implements AfterViewInit, OnDestroy {

    private readonly editorHost = viewChild.required<ElementRef<HTMLDivElement>>('editorHost');

    readonly value = model<string>('');

    readonly placeholder = input<string>(
        'Ingrese la descripción...',
    );

    readonly maxLength = input<number>(
        2000,
    );

    readonly minHeight = input<string>(
        '150px',
    );

    readonly disabled = input<boolean>(
        false,
    );

    readonly readOnly = input<boolean>(
        false,
        {
            alias: 'readonly',
        },
    );

    readonly invalid = input<boolean>(
        false,
    );

    readonly touched = output<void>();

    private readonly editorInstance = signal<Editor | null>(
        null,
    );

    private readonly editorRevision = signal<number>(
        0,
    );

    readonly canEdit = computed<boolean>(
        () =>
            !this.disabled() &&
            !this.readOnly(),
    );

    readonly characterCount = computed<number>(
        () => {
            this.editorRevision();

            const storage =
                this.editorInstance()?.storage as
                    | {
                    characterCount?: {
                        characters: () => number;
                    };
                }
                    | undefined;

            return (
                storage
                    ?.characterCount
                    ?.characters() ?? 0
            );
        },
    );

    readonly maximumReached = computed<boolean>(
        () =>
            this.characterCount() >=
            this.maxLength(),
    );

    private readonly synchronizeEditorEffect = effect(
        () => {
            const editor =
                this.editorInstance();

            const value =
                this.value();

            const editable =
                this.canEdit();

            if (!editor) {
                return;
            }

            editor.setEditable(
                editable,
                false,
            );

            const currentValue =
                this.getEditorValue(
                    editor,
                );

            if (
                currentValue ===
                value
            ) {
                return;
            }

            editor.commands.setContent(
                value || '',
                {
                    emitUpdate: false,
                },
            );

            this.refreshToolbar();
        },
    );

    ngAfterViewInit(): void {
        const editor =
            new Editor({
                element:
                this.editorHost()
                    .nativeElement,

                extensions: [
                    StarterKit.configure({
                        heading: {
                            levels: [
                                2,
                                3,
                            ],
                        },
                    }),

                    TextAlign.configure({
                        types: [
                            'heading',
                            'paragraph',
                        ],
                        alignments: [
                            'left',
                            'center',
                            'right',
                            'justify',
                        ],
                    }),

                    Placeholder.configure({
                        placeholder:
                            this.placeholder(),
                    }),

                    CharacterCount.configure({
                        limit:
                            this.maxLength(),
                    }),
                ],

                content:
                    this.value(),

                editable:
                    this.canEdit(),

                editorProps: {
                    attributes: {
                        class:
                            'tiptap',
                        role:
                            'textbox',
                        'aria-multiline':
                            'true',
                        'aria-label':
                            this.placeholder(),
                    },
                },

                onCreate: ({
                               editor: createdEditor,
                           }) => {
                    createdEditor.setEditable(
                        this.canEdit(),
                        false,
                    );

                    this.refreshToolbar();
                },

                onUpdate: ({
                               editor: updatedEditor,
                           }) => {
                    const updatedValue =
                        this.getEditorValue(
                            updatedEditor,
                        );

                    if (
                        updatedValue !==
                        this.value()
                    ) {
                        this.value.set(
                            updatedValue,
                        );
                    }

                    this.refreshToolbar();
                },

                onSelectionUpdate: () => {
                    this.refreshToolbar();
                },

                onTransaction: () => {
                    this.refreshToolbar();
                },

                onBlur: () => {
                    this.touched.emit();
                },
            });

        this.editorInstance.set(
            editor,
        );

        this.refreshToolbar();
    }

    ngOnDestroy(): void {
        this.editorInstance()
            ?.destroy();

        this.editorInstance.set(
            null,
        );
    }

    toggleBold(): void {
        if (!this.canEdit()) {
            return;
        }

        this.editorInstance()
            ?.chain()
            .focus()
            .toggleBold()
            .run();
    }

    toggleItalic(): void {
        if (!this.canEdit()) {
            return;
        }

        this.editorInstance()
            ?.chain()
            .focus()
            .toggleItalic()
            .run();
    }

    toggleUnderline(): void {
        if (!this.canEdit()) {
            return;
        }

        this.editorInstance()
            ?.chain()
            .focus()
            .toggleUnderline()
            .run();
    }

    toggleStrike(): void {
        if (!this.canEdit()) {
            return;
        }

        this.editorInstance()
            ?.chain()
            .focus()
            .toggleStrike()
            .run();
    }

    setParagraph(): void {
        if (!this.canEdit()) {
            return;
        }

        this.editorInstance()
            ?.chain()
            .focus()
            .setParagraph()
            .run();
    }

    toggleHeading(
        level: 2 | 3,
    ): void {
        if (!this.canEdit()) {
            return;
        }

        this.editorInstance()
            ?.chain()
            .focus()
            .toggleHeading({
                level,
            })
            .run();
    }

    toggleBulletList(): void {
        if (!this.canEdit()) {
            return;
        }

        this.editorInstance()
            ?.chain()
            .focus()
            .toggleBulletList()
            .run();
    }

    toggleOrderedList(): void {
        if (!this.canEdit()) {
            return;
        }

        this.editorInstance()
            ?.chain()
            .focus()
            .toggleOrderedList()
            .run();
    }

    setTextAlign(
        alignment: TextAlignment,
    ): void {
        if (!this.canEdit()) {
            return;
        }

        this.editorInstance()
            ?.chain()
            .focus()
            .setTextAlign(
                alignment,
            )
            .run();
    }

    undo(): void {
        if (
            !this.canEdit() ||
            !this.canUndo()
        ) {
            return;
        }

        this.editorInstance()
            ?.chain()
            .focus()
            .undo()
            .run();
    }

    redo(): void {
        if (
            !this.canEdit() ||
            !this.canRedo()
        ) {
            return;
        }

        this.editorInstance()
            ?.chain()
            .focus()
            .redo()
            .run();
    }

    clearContent(): void {
        if (!this.canEdit()) {
            return;
        }

        this.editorInstance()
            ?.commands
            .clearContent(false);

        this.value.set('');

        this.refreshToolbar();
    }

    isActive(
        name: string,
        attributes?: Record<string, unknown>,
    ): boolean {
        this.editorRevision();

        return (
            this.editorInstance()
                ?.isActive(
                    name,
                    attributes,
                ) ?? false
        );
    }

    isTextAlignActive(
        alignment: TextAlignment,
    ): boolean {
        this.editorRevision();

        return (
            this.editorInstance()
                ?.isActive({
                    textAlign:
                    alignment,
                }) ?? false
        );
    }

    canUndo(): boolean {
        this.editorRevision();

        return (
            this.editorInstance()
                ?.can()
                .chain()
                .undo()
                .run() ?? false
        );
    }

    canRedo(): boolean {
        this.editorRevision();

        return (
            this.editorInstance()
                ?.can()
                .chain()
                .redo()
                .run() ?? false
        );
    }

    getCharacterCount(): number {
        return this.characterCount();
    }

    private getEditorValue(
        editor: Editor,
    ): string {
        const plainText =
            editor
                .getText()
                .trim();

        return plainText.length === 0
            ? ''
            : editor.getHTML();
    }

    private refreshToolbar(): void {
        this.editorRevision.update(
            (revision) =>
                revision + 1,
        );
    }
}