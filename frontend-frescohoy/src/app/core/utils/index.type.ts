export type RowAction = {
    label: string;
    svgIcon: string;
    class: string;
    action: () => void;
}

export type CellRenderResult = {
    text: string;
    class?: string;
    ngClass?: string | string[] | Record<string, boolean>;
    title?: string;
    svgIcon?: string;
    iconClass?: string;
    imageUrl?: string;
    secondaryText?: string;
    secondaryClass?: string;
    expandable?: boolean;
    expanded?: boolean;
    expandLabel?: string;
    collapseLabel?: string;
    toggleExpand?: () => void;
}

export type ColumnDef<T extends object> = {
    field: Extract<keyof T, string>;
    header: string;
    headerClass: string;
    cellClass: string;
    cellRenderer?: (row: T) => CellRenderResult;
}

export type CustomSelectValue = string | number | boolean | null;

export type CustomSelectOption = {
    value: CustomSelectValue;
    label: string;
    disabled?: boolean;
}

export type StatCard = {
    title: string;
    value: string;
    subtext: string;
    svgIcon: string;
    iconClass: string;
    iconBgClass: string;
    subtextClass?: string;
}

export type CardVariant = 'default' | 'right-icon';

export type QuickActionCardVariant =
    | 'emerald'
    | 'blue'
    | 'amber'
    | 'rose'
    | 'teal'
    | 'purple'
    | 'cyan'
    | 'gray'
    | 'indigo';

export type QuickActionCardVariantStyle = {
    bg: string;
    iconBg: string;
    iconColor: string;
}

export type QuickActionCardItem<T = unknown> = {
    id?: string | number;
    payload?: T;
    title: string;
    description?: string;
    iconSvg?: string;
    variant?: QuickActionCardVariant;
    badge?: string | number;
    disabled?: boolean;
    customBgClass?: string;
    customIconBgClass?: string;
    customIconColorClass?: string;
}

export type MonthlyChartItem = {
    key: string;
    label: string;
    value: number;
}

export type MonthlyChartModel = {
    title: string;
    items: readonly MonthlyChartItem[];
    emptyMessage?: string;
}

export type MonthlyChartPoint = {
    x: number;
    y: number;
} & MonthlyChartItem

export type CountryOption = {
    iso2: string;
    name: string;
    dialCode: string;
}

export type GridCardStatus = {
    text: string;
    class: string;
}

export type GridCardFooter = {
    label: string;
    value: string;
}

export type GridCardItem<T = unknown> = {
    id: string | number;
    raw: T;
    code?: string;
    title: string;
    meta?: string;
    description?: string | null;
    descriptionLimit?: number;
    imageUrl?: string | null;
    fallbackIcon?: string;
    status?: GridCardStatus;
    footer?: GridCardFooter;
    actions?: RowAction[];
}

export type MediaFileType = 'image' | 'video';

export type MediaUploadStatus =
    | 'pending'
    | 'validating'
    | 'ready'
    | 'uploading'
    | 'uploaded'
    | 'error';

export type MediaValidationErrorKind =
    | 'invalid-type'
    | 'invalid-extension'
    | 'maximum-files'
    | 'maximum-file-size'
    | 'maximum-total-size'
    | 'duplicated-file'
    | 'empty-file'
    | 'preview-error';

export type MediaUploaderConfig = {
    acceptedTypes: readonly MediaFileType[];
    acceptedExtensions: readonly string[];
    acceptedMimeTypes?: readonly string[];
    maxFiles: number;
    maxFileSize: number;
    maxImageSize?: number;
    maxVideoSize?: number;
    maxTotalSize?: number;
    allowMultiple: boolean;
    allowDragDrop: boolean;
    allowDuplicates: boolean;
    showPreview: boolean;
    disabled?: boolean;
}

export type MediaPreviewItem = {
    id: string;
    file: File;
    previewUrl: string | null;
    type: MediaFileType;
    name: string;
    extension: string;
    mimeType: string;
    size: number;
    formattedSize: string;
    status: MediaUploadStatus;
    progress: number;
    errors: readonly MediaValidationError[];
}

export type MediaValidationError = {
    kind: MediaValidationErrorKind;
    message: string;
    file?: File;
    fileName?: string;
}

export type MediaFilesChangeEvent = {
    files: File[];
    previewItems: MediaPreviewItem[];
    addedFiles: File[];
    rejectedFiles: File[];
    errors: MediaValidationError[];
}

export type MediaFileAddedEvent = {
    file: File;
    previewItem: MediaPreviewItem;
    files: File[];
}

export type MediaFileRemovedEvent = {
    file: File;
    previewItem: MediaPreviewItem;
    remainingFiles: File[];
}

export type MediaUploadProgressEvent = {
    id: string;
    file: File;
    progress: number;
    status: MediaUploadStatus;
}

export type MediaUploaderState = {
    files: File[];
    previewItems: MediaPreviewItem[];
    errors: MediaValidationError[];
    isDragging: boolean;
    isProcessing: boolean;
}

export const DEFAULT_MEDIA_UPLOADER_CONFIG: MediaUploaderConfig = {
    acceptedTypes: ['image', 'video'],
    acceptedExtensions: [
        'jpg',
        'jpeg',
        'png',
        'webp',
        'gif',
        'mp4',
        'webm',
        'mov',
        'avi',
    ],
    acceptedMimeTypes: [
        'image/jpeg',
        'image/png',
        'image/webp',
        'image/gif',
        'video/mp4',
        'video/webm',
        'video/quicktime',
        'video/x-msvideo',
        'video/avi',
        'application/x-troff-msvideo',
        'application/octet-stream',
    ],
    maxFiles: 20,
    maxFileSize: 100 * 1024 * 1024,
    maxImageSize: 5 * 1024 * 1024,
    maxVideoSize: 100 * 1024 * 1024,
    maxTotalSize: 500 * 1024 * 1024,
    allowMultiple: true,
    allowDragDrop: true,
    allowDuplicates: false,
    showPreview: true,
    disabled: false,
};

export const IMAGE_MEDIA_UPLOADER_CONFIG: MediaUploaderConfig = {
    acceptedTypes: ['image'],
    acceptedExtensions: ['jpg', 'jpeg', 'png', 'webp', 'gif'],
    acceptedMimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
    maxFiles: 20,
    maxFileSize: 5 * 1024 * 1024,
    maxImageSize: 5 * 1024 * 1024,
    maxTotalSize: 100 * 1024 * 1024,
    allowMultiple: true,
    allowDragDrop: true,
    allowDuplicates: false,
    showPreview: true,
    disabled: false,
};

export const VIDEO_MEDIA_UPLOADER_CONFIG: MediaUploaderConfig = {
    acceptedTypes: ['video'],
    acceptedExtensions: ['mp4', 'webm', 'mov', 'avi'],
    acceptedMimeTypes: [
        'video/mp4',
        'video/webm',
        'video/quicktime',
        'video/x-msvideo',
        'video/avi',
        'application/x-troff-msvideo',
        'application/octet-stream',
    ],
    maxFiles: 5,
    maxFileSize: 100 * 1024 * 1024,
    maxVideoSize: 100 * 1024 * 1024,
    maxTotalSize: 500 * 1024 * 1024,
    allowMultiple: true,
    allowDragDrop: true,
    allowDuplicates: false,
    showPreview: true,
    disabled: false,
};

export const PRODUCT_MEDIA_UPLOADER_CONFIG: MediaUploaderConfig = {
    acceptedTypes: ['image', 'video'],
    acceptedExtensions: [
        'jpg',
        'jpeg',
        'png',
        'webp',
        'gif',
        'mp4',
        'webm',
        'mov',
        'avi',
    ],
    acceptedMimeTypes: [
        'image/jpeg',
        'image/png',
        'image/webp',
        'image/gif',
        'video/mp4',
        'video/webm',
        'video/quicktime',
        'video/x-msvideo',
        'video/avi',
        'application/x-troff-msvideo',
        'application/octet-stream',
    ],
    maxFiles: 20,
    maxFileSize: 100 * 1024 * 1024,
    maxImageSize: 5 * 1024 * 1024,
    maxVideoSize: 100 * 1024 * 1024,
    maxTotalSize: 500 * 1024 * 1024,
    allowMultiple: true,
    allowDragDrop: true,
    allowDuplicates: false,
    showPreview: true,
    disabled: false,
};

export type DataViewBadge = {
    text: string;
    class?: string;
}

export type DataViewMeta = DataViewBadge;

export type DataViewSideValue = {
    label: string;
    value: string | number;
    subtext?: string;
    class?: string;
}

export type DataViewMetric = {
    label: string;
    value: string | number;
    containerClass?: string;
    labelClass?: string;
    valueClass?: string;
}

export type DataViewItem = {
    id: string | number;
    badges?: DataViewBadge[];
    title?: string;
    description?: string;
    meta?: DataViewMeta[];
    sideValue?: DataViewSideValue;
    metrics?: DataViewMetric[];
}
