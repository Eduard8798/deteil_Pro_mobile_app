type Stage = 'Cloudinary' | 'Order API';

function safeMessage(value: unknown): string {
    if (typeof value !== 'string') return '';
    // Drop sensitive messages entirely, including echoed credentials and signed URLs.
    if (/authorization|bearer|basic\s|token|credential|password|secret|api[_ -]?key|signature|cookie|upload[_ -]?preset\s*[:=]|:\/\/|[\w-]{24,}|eyJ[\w-]+\.|[\w.-]+@[\w.-]+|\d{9,}/i.test(value)) {
        return '[sensitive details omitted]';
    }
    return value.replace(/[\r\n\t]+/g, ' ').slice(0, 300);
}

export function orderErrorMessage(stage: Stage, error: unknown): string {
    const fallback = stage === 'Cloudinary'
        ? 'Photo upload failed. Your photos are still selected.'
        : 'Could not submit the order. Your photos are still selected.';
    if (!__DEV__) return fallback;

    const failure = error as {
        status?: unknown;
        originalStatus?: unknown;
        data?: {message?: unknown; error?: unknown};
        message?: unknown;
        error?: unknown;
    } | null;
    const status = failure?.originalStatus ?? failure?.status;
    const label = typeof status === 'number' ? `HTTP ${status}` : safeMessage(status);
    // Parsing errors can contain raw HTML or response fragments.
    const message = failure?.status === 'PARSING_ERROR'
        ? 'Invalid response format'
        : failure?.data?.message ?? failure?.data?.error ?? failure?.message ?? failure?.error;
    const detail = (Array.isArray(message) ? message : [message])
        .map(safeMessage).filter(Boolean).join(', ').slice(0, 500);
    const diagnostic = [stage, label, detail || 'No error message returned'].filter(Boolean).join(' · ');
    console.warn('[ORDER-01]', diagnostic);
    return diagnostic;
}
