import { isPlatformServer } from '@angular/common';
import {
    inject,
    Injectable,
    makeStateKey,
    PLATFORM_ID,
    TransferState,
} from '@angular/core';

const STORAGE_STATE_KEY = makeStateKey<[string, string][]>('APP_STORAGE_STATE');

@Injectable({ providedIn: 'root' })
export class LocalStorage {
    private readonly transferState = inject(TransferState);
    private readonly isServer = isPlatformServer(inject(PLATFORM_ID));
    private readonly storage = new Map<string, string>();

    constructor() {
        if (!this.isServer) {
            const state = this.transferState.get(STORAGE_STATE_KEY, []);

            new Map(state).forEach((value, key) => {
                if (value !== null && value !== undefined) {
                    window.localStorage.setItem(key, value);
                }
            });

            this.transferState.remove(STORAGE_STATE_KEY);
        }
    }

    private updateTransferState(map: Map<string, string>): void {
        this.transferState.set(STORAGE_STATE_KEY, Array.from(map.entries()));
    }

    get length(): number {
        if (this.isServer) {
            return this.storage.size;
        }

        return window.localStorage.length;
    }

    setItem(key: string, value: string): void {
        if (this.isServer) {
            this.storage.set(key, value);
            this.updateTransferState(this.storage);
            return;
        }

        window.localStorage.setItem(key, value);
    }

    getItem(key: string): string | null {
        if (this.isServer) {
            return this.storage.get(key) ?? null;
        }

        return window.localStorage.getItem(key);
    }

    removeItem(key: string): void {
        if (this.isServer) {
            this.storage.delete(key);
            this.updateTransferState(this.storage);
            return;
        }

        window.localStorage.removeItem(key);
    }

    clear(): void {
        if (this.isServer) {
            this.storage.clear();
            this.updateTransferState(this.storage);
            return;
        }

        window.localStorage.clear();
    }

    key(index: number): string | null {
        if (this.isServer) {
            return Array.from(this.storage.keys())[index] ?? null;
        }

        return window.localStorage.key(index);
    }
}